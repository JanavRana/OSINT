import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  THEME_PRESETS,
  useNotificationPrefs,
  useThemeSettings,
} from "@/hooks/use-settings";
import { getUser, isAuthenticated } from "@/lib/auth";
import { redirectToAuthModal } from "@/lib/auth-redirect";
import { Palette, User, Bell, Check, Sun, Moon, Mail, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/settings")({
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) redirectToAuthModal(location);
  },
  head: () => ({ meta: [{ title: "Settings — IntelWeave" }] }),
  component: Settings,
});

const themePresets = THEME_PRESETS;

function ProfileSection() {
  const user = getUser();

  return (
    <section className="pb-8 border-b border-border space-y-4">
      <div className="flex items-center gap-2">
        <User className="h-4 w-4 text-primary" aria-hidden="true" />
        <h2 className="font-display text-sm font-semibold text-foreground">Account</h2>
      </div>
      
      {user ? (
        <div className="space-y-3 font-mono text-xs">
          <div className="flex items-center gap-3 p-3 rounded-sm bg-surface-2 border border-border">
            <div className="h-9 w-9 rounded-sm bg-surface-3 border border-border grid place-items-center text-sm font-bold text-primary shrink-0">
              {user.email[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0 font-sans">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="text-xs font-mono font-bold text-foreground">{user.email}</span>
              </div>
              {user.fullName && (
                <div className="text-xs text-muted-foreground mt-0.5">{user.fullName}</div>
              )}
            </div>
            {user.isVerified && (
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-success bg-success/10 border border-success/30 px-2 py-0.5 rounded-sm flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> VERIFIED
              </span>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-sm bg-surface-2 border border-border">
              <div className="text-[9px] uppercase tracking-widest text-muted-foreground">Account Identifier</div>
              <div className="font-bold text-foreground mt-0.5 truncate">{user.id}</div>
            </div>
            <div className="p-2.5 rounded-sm bg-surface-2 border border-border">
              <div className="text-[9px] uppercase tracking-widest text-muted-foreground">Provisioned Date</div>
              <div className="font-bold text-foreground mt-0.5">{new Date(user.createdAt).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-sm bg-surface-2 border border-border text-xs font-mono text-muted-foreground">
          No session active. Please authenticate.
        </div>
      )}
    </section>
  );
}

function AppearanceSection() {
  const { theme, setPreset, mode, setMode } = useThemeSettings();

  const handleSelectPreset = (name: string) => {
    const preset = themePresets.find((p) => p.name === name);
    if (preset) {
      setPreset(name, preset.primary, preset.accent);
      toast.success(`Switched to ${name} palette`);
    }
  };

  const handleModeChange = (newMode: "light" | "dark") => {
    setMode(newMode);
    toast.success(`Switched to ${newMode} mode`);
  };

  return (
    <section className="pb-8 border-b border-border space-y-5">
      <div className="flex items-center gap-2">
        <Palette className="h-4 w-4 text-primary" aria-hidden="true" />
        <h2 className="font-display text-sm font-semibold text-foreground">Appearance & Palette</h2>
      </div>
      
      {/* Mode choice */}
      <div className="mb-4">
        <Label className="text-xs font-mono text-muted-foreground uppercase">Display Mode</Label>
        <div className="mt-1.5 grid grid-cols-2 gap-2 font-mono text-xs" role="group" aria-label="Theme mode">
          <button
            type="button"
            aria-pressed={mode === "dark"}
            className={`p-2.5 rounded-sm border ${mode === "dark" ? "border-primary bg-primary/10 text-foreground font-bold" : "border-border bg-surface-2 text-muted-foreground"} flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
            onClick={() => handleModeChange("dark")}
          >
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dark Workstation</span>
            {mode === "dark" && <Check className="h-3.5 w-3.5 ml-auto text-primary" aria-hidden="true" />}
          </button>
          <button
            type="button"
            aria-pressed={mode === "light"}
            className={`p-2.5 rounded-sm border ${mode === "light" ? "border-primary bg-primary/10 text-foreground font-bold" : "border-border bg-surface-2 text-muted-foreground"} flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
            onClick={() => handleModeChange("light")}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Light Paper</span>
            {mode === "light" && <Check className="h-3.5 w-3.5 ml-auto text-primary" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Preset choice */}
      <div>
        <Label className="text-xs font-mono text-muted-foreground uppercase">Accent Preset</Label>
        <div className="mt-1.5 grid grid-cols-2 md:grid-cols-4 gap-2 font-mono text-xs" role="group" aria-label="Accent color preset">
          {themePresets.map(({ name, primary, accent, lightPrimary, lightAccent }) => {
            const active = theme.preset === name;
            const swatchPrimary = mode === "light" ? lightPrimary : primary;
            const swatchAccent = mode === "light" ? lightAccent : accent;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={active}
                className={`p-2.5 rounded-sm border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${active ? "border-primary bg-primary/10 text-foreground font-bold" : "border-border bg-surface-2 text-muted-foreground"}`}
                onClick={() => handleSelectPreset(name)}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{name}</span>
                  {active && <Check className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />}
                </div>
                <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full border border-border/50" style={{ background: swatchPrimary }} />
                  <span className="h-2.5 w-2.5 rounded-full border border-border/50" style={{ background: swatchAccent }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function NotificationsSection() {
  const { prefs, toggle } = useNotificationPrefs();

  const handleToggle = () => {
    const next = !prefs.investigationUpdates;
    toggle("investigationUpdates");
    toast.info(next ? "In-app notifications enabled" : "In-app notifications muted");
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
        <h2 className="font-display text-sm font-semibold text-foreground">Notifications</h2>
      </div>
      
      <div className="flex items-center justify-between gap-4 py-3">
        <div>
          <div className="text-sm font-medium text-foreground">In-App Investigation Notifications</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Show local in-app updates when investigation actions complete or fail
          </div>
        </div>
        <Switch
          checked={prefs.investigationUpdates}
          onCheckedChange={handleToggle}
          aria-label="Toggle in-app notifications"
        />
      </div>
    </section>
  );
}

function Settings() {
  return (
    <AppShell 
      title="Settings" 
      subtitle="Account details, workspace theme, and in-app notification preferences"
    >
      <div className="max-w-3xl space-y-8">
        <ProfileSection />
        <AppearanceSection />
        <NotificationsSection />
      </div>
    </AppShell>
  );
}

