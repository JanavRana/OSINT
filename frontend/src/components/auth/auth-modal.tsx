import { useState, useRef, useEffect, useCallback } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useRouter } from "@tanstack/react-router";
import {
  X,
  ArrowRight,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useSignup,
  useVerifyOtp,
  useLogin,
  useResendOtp,
} from "@/hooks/use-auth";
import { sanitizeRedirect } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";

export type AuthModalMode = "login" | "signup";
type Step = "mode" | "otp";

function useCountdown(active: boolean) {
  const [seconds, setSeconds] = useState(300);
  useEffect(() => {
    if (!active) {
      setSeconds(300);
      return;
    }
    const id = window.setInterval(
      () => setSeconds((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [active]);

  const reset = useCallback(() => setSeconds(300), []);
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return { display: `${mm}:${ss}`, expired: seconds === 0, reset };
}

export interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: AuthModalMode;
  redirectTo?: string;
  /** Optional hook called right before navigating after successful login/OTP. */
  onAuthenticated?: (destination: string) => void;
}

export function AuthModal({
  open,
  onOpenChange,
  initialMode = "login",
  redirectTo = "/dashboard",
  onAuthenticated,
}: AuthModalProps) {
  const router = useRouter();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [step, setStep] = useState<Step>("mode");
  const [email, setEmail] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const signup = useSignup();
  const verifyOtp = useVerifyOtp();
  const login = useLogin();
  const resendOtp = useResendOtp();
  const countdown = useCountdown(open && step === "otp");

  const resetErrors = useCallback(() => {
    signup.reset();
    verifyOtp.reset();
    login.reset();
    resendOtp.reset();
  }, [signup.reset, verifyOtp.reset, login.reset, resendOtp.reset]);

  // Synchronize requested mode whenever the dialog opens fresh.
  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setStep("mode");
      setShowPassword(false);
      setOtp(["", "", "", "", "", ""]);
      resetErrors();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialMode]);

  const finishAuth = useCallback(() => {
    const safeTarget = sanitizeRedirect(redirectTo);
    if (onAuthenticated) {
      onAuthenticated(safeTarget);
    } else {
      onOpenChange(false);
    }
    router.history.push(safeTarget);
  }, [onAuthenticated, onOpenChange, redirectTo, router]);

  const switchMode = (next: AuthModalMode) => {
    if (next === mode) return;
    setMode(next);
    setStep("mode");
    resetErrors();
  };

  const handleOtpChange = useCallback((idx: number, val: string) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    setOtp((prev) => {
      const next = [...prev];
      next[idx] = digit;
      return next;
    });
    if (digit && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  }, []);

  const handleOtpKeyDown = useCallback(
    (idx: number, e: React.KeyboardEvent) => {
      if (e.key === "Backspace" && !otp[idx] && idx > 0) {
        otpRefs.current[idx - 1]?.focus();
      }
    },
    [otp],
  );

  const handleOtpPaste = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault();
    const digits = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    setOtp((prev) => {
      const next = [...prev];
      digits.split("").forEach((d, i) => {
        next[i] = d;
      });
      return next;
    });
    otpRefs.current[Math.min(digits.length, 5)]?.focus();
  }, []);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !fullName.trim() || !password) return;
    try {
      await signup.mutate({
        email: email.trim(),
        fullName: fullName.trim(),
        password,
      });
      setPendingEmail(email.trim());
      setStep("otp");
    } catch {
      /* error shown via signup.error */
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    try {
      await login.mutate({ email: email.trim(), password });
      finishAuth();
    } catch {
      /* error shown via login.error */
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 6) return;
    try {
      await verifyOtp.mutate({ email: pendingEmail, otp: code });
      finishAuth();
    } catch {
      /* error shown via verifyOtp.error */
    }
  }

  async function handleResend() {
    try {
      await resendOtp.mutate({ email: pendingEmail });
      setOtp(["", "", "", "", "", ""]);
      countdown.reset();
      otpRefs.current[0]?.focus();
    } catch {
      /* error shown via resendOtp.error */
    }
  }

  const currentError =
    step === "otp"
      ? verifyOtp.error || resendOtp.error
      : mode === "login"
        ? login.error
        : signup.error;

  const isBusy =
    login.isPending || signup.isPending || verifyOtp.isPending || resendOtp.isPending;

  const safeDestination = sanitizeRedirect(redirectTo);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        {/* Subtle dimmed backdrop — click outside closes via Radix default */}
        <DialogPrimitive.Overlay className="landing-dark iw-modal-overlay fixed inset-0 z-50 bg-black/78 backdrop-blur-[3px]" />

        <DialogPrimitive.Content
          aria-describedby="auth-modal-description"
          className={cn(
            "landing-dark iw-modal-panel fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "w-[calc(100vw-2rem)] max-w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto",
            "bg-surface text-foreground border border-border rounded-[2px] shadow-2xl",
            "focus:outline-none",
          )}
        >
          {/* Razor-thin Signal Brass top register rule */}
          <span
            aria-hidden="true"
            className="block h-[2px] w-full bg-primary"
          />

          {/* Modal header */}
          <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-4 border-b border-border bg-sidebar/75">
            <div className="flex items-start gap-3 min-w-0">
              <span
                aria-hidden="true"
                className="h-8 w-8 shrink-0 rounded-[2px] bg-primary text-primary-foreground grid place-items-center font-mono text-xs font-bold tracking-tighter mt-0.5"
              >
                IW
              </span>
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-lg font-semibold tracking-tight text-foreground leading-tight">
                  {step === "otp"
                    ? "Verify One-Time Code"
                    : mode === "login"
                      ? "Sign in to IntelWeave"
                      : "Create Investigator Account"}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description
                  id="auth-modal-description"
                  className="text-xs text-muted-foreground mt-1 leading-snug"
                >
                  {step === "otp" ? (
                    <>
                      Enter the 6-digit code sent to{" "}
                      <span className="font-mono text-foreground break-all">
                        {pendingEmail}
                      </span>
                      .
                    </>
                  ) : mode === "login" ? (
                    safeDestination !== "/dashboard" ? (
                      <>
                        Authenticate to continue to{" "}
                        <span className="font-mono text-foreground">
                          {safeDestination.split("?")[0]}
                        </span>
                        .
                      </>
                    ) : (
                      "Enter your credentials to open the investigation workspace."
                    )
                  ) : (
                    "Provision a new analyst account with email OTP verification."
                  )}
                </DialogPrimitive.Description>
              </div>
            </div>

            <DialogPrimitive.Close
              aria-label="Close authentication dialog"
              className="h-8 w-8 shrink-0 -mr-1.5 -mt-0.5 grid place-items-center rounded-[2px] border border-transparent text-muted-foreground hover:text-foreground hover:border-border hover:bg-surface-2 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          {/* Hairline mode switch (hidden during OTP step) */}
          {step === "mode" && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 border-b border-border bg-background/40"
            >
              {(
                [
                  { id: "login", label: "Sign In" },
                  { id: "signup", label: "Register" },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMode(tab.id)}
                    className={cn(
                      "relative py-3 font-mono text-[11px] uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer",
                      active
                        ? "text-foreground font-semibold bg-surface"
                        : "text-muted-foreground hover:text-foreground hover:bg-surface/45",
                    )}
                  >
                    {tab.label}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute bottom-0 left-0 right-0 h-[2px] transition-colors",
                        active ? "bg-primary" : "bg-transparent",
                      )}
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* Form body */}
          <div className="px-6 py-6">
            {step === "otp" ? (
              <form
                onSubmit={handleVerifyOtp}
                className="space-y-5 font-mono"
                key="otp-step"
              >
                <div>
                  <Label className="sr-only">One-time verification code</Label>
                  <div
                    className="grid grid-cols-6 gap-2"
                    onPaste={handleOtpPaste}
                  >
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => {
                          otpRefs.current[i] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={i === 0 ? "one-time-code" : "off"}
                        maxLength={1}
                        autoFocus={i === 0}
                        value={digit}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        aria-label={`Verification digit ${i + 1}`}
                        className="h-12 w-full rounded-[2px] border border-border bg-background text-center text-lg font-semibold tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary transition-colors"
                      />
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-accent"
                        aria-hidden="true"
                      />
                      6-digit code required
                    </span>
                    {countdown.expired ? (
                      <span className="text-destructive font-semibold">
                        Code expired
                      </span>
                    ) : (
                      <span className="tabular-nums">
                        Expires in{" "}
                        <strong className="text-foreground">
                          {countdown.display}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>

                {currentError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 text-xs font-sans text-destructive bg-destructive/10 border border-destructive/35 rounded-[2px] px-3 py-2.5"
                  >
                    <AlertCircle
                      className="h-4 w-4 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{currentError.message}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={otp.join("").length < 6 || verifyOtp.isPending}
                  className="w-full h-10 rounded-[2px] bg-primary text-primary-foreground hover:bg-primary/90 active:translate-y-px transition-all font-mono text-xs uppercase tracking-wider gap-2"
                >
                  {verifyOtp.isPending ? (
                    <>
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      Verifying…
                    </>
                  ) : (
                    <>
                      Verify &amp; Sign In
                      <CheckCircle2
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </Button>

                <div className="pt-2 flex items-center justify-between gap-3 border-t border-border/60 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("mode");
                      setOtp(["", "", "", "", "", ""]);
                      resetErrors();
                    }}
                    className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    ← Back to registration
                  </button>

                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendOtp.isPending}
                    className="text-primary hover:underline inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={cn(
                        "h-3 w-3",
                        resendOtp.isPending && "animate-spin",
                      )}
                      aria-hidden="true"
                    />
                    {resendOtp.isPending ? "Sending…" : "Resend code"}
                  </button>
                </div>
              </form>
            ) : (
              <form
                key={mode}
                className="space-y-4 font-mono text-xs"
                onSubmit={mode === "login" ? handleLogin : handleSignup}
              >
                {mode === "signup" && (
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="auth-modal-full-name"
                      className="text-[11px] uppercase tracking-wider text-muted-foreground"
                    >
                      Full Name
                    </Label>
                    <Input
                      id="auth-modal-full-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Analyst Name"
                      autoComplete="name"
                      className="h-10 rounded-[2px] bg-background border-border text-sm font-sans focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                      required
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label
                    htmlFor="auth-modal-email"
                    className="text-[11px] uppercase tracking-wider text-muted-foreground"
                  >
                    Analyst Email
                  </Label>
                  <Input
                    id="auth-modal-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="analyst@example.org"
                    autoComplete="email"
                    autoFocus={mode === "login"}
                    className="h-10 rounded-[2px] bg-background border-border text-sm font-sans focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="auth-modal-password"
                      className="text-[11px] uppercase tracking-wider text-muted-foreground"
                    >
                      Password
                    </Label>
                    {mode === "signup" && (
                      <span className="text-[11px] text-muted-foreground">
                        Min. 8 characters
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Input
                      id="auth-modal-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      minLength={mode === "signup" ? 8 : undefined}
                      className="h-10 rounded-[2px] bg-background border-border text-sm font-sans pr-10 focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                      required
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-0 top-0 h-10 w-10 grid place-items-center text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-[2px] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {currentError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 text-xs font-sans text-destructive bg-destructive/10 border border-destructive/35 rounded-[2px] px-3 py-2.5"
                  >
                    <AlertCircle
                      className="h-4 w-4 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{currentError.message}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isBusy}
                  className="w-full h-10 mt-1 rounded-[2px] bg-primary text-primary-foreground hover:bg-primary/90 active:translate-y-px transition-all font-mono text-xs uppercase tracking-wider gap-2"
                >
                  {signup.isPending || login.isPending ? (
                    <>
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      {mode === "login" ? "Authenticating…" : "Provisioning…"}
                    </>
                  ) : mode === "login" ? (
                    <>
                      Sign In
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Create Account
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </form>
            )}
          </div>

          {/* Provenance footer */}
          <div className="px-6 py-3 border-t border-border bg-sidebar/55 flex items-center justify-between gap-4 font-mono text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="h-3.5 w-3.5 text-accent shrink-0"
                aria-hidden="true"
              />
              Public-source OSINT only
            </span>
            <span>Session persisted</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
