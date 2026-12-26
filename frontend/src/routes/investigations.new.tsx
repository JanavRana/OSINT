import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { isAuthenticated } from "@/lib/auth";
import { redirectToAuthModal } from "@/lib/auth-redirect";
import { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { useCreateInvestigation } from "@/hooks/use-osint-data";
import { cn } from "@/lib/utils";
import type { IdentifierType, Severity } from "@/types/domain";

export const Route = createFileRoute("/investigations/new")({
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) redirectToAuthModal(location);
  },
  head: () => ({ meta: [{ title: "New Investigation — IntelWeave" }] }),
  component: New,
});

function detectIdentifierType(target: string): { type: IdentifierType; label: string } {
  const cleaned = target.trim();
  if (!cleaned) return { type: "domain", label: "Domain" };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return { type: "email", label: "Email" };
  if (/^0x[a-fA-F0-9]{40}$/.test(cleaned)) return { type: "wallet", label: "Ethereum Wallet" };
  if (/^(bc1[a-zA-Z0-9]{25,87}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(cleaned))
    return { type: "wallet", label: "Bitcoin Wallet" };
  if (/^(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$|^(?:[0-9A-Fa-f]{4}\.){2}[0-9A-Fa-f]{4}$/.test(cleaned))
    return { type: "mac", label: "MAC / BSSID" };
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(cleaned)) {
    const octets = cleaned.split(".").map(Number);
    if (octets.every((o) => o >= 0 && o <= 255)) return { type: "ip", label: "IPv4 Address" };
  }
  if (cleaned.includes(":") && /^[0-9a-fA-F:]+$/.test(cleaned)) return { type: "ip", label: "IPv6 Address" };
  if (/^\+?[\d\s\-()]{7,20}$/.test(cleaned) && cleaned.replace(/\D/g, "").length >= 7)
    return { type: "phone", label: "Phone" };
  if (cleaned.startsWith("@") && cleaned.length > 1) return { type: "username", label: "Username" };
  if (cleaned.includes(".") && !/\s/.test(cleaned)) return { type: "domain", label: "Domain" };
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleaned)) return { type: "wallet", label: "Solana Wallet" };
  return { type: "username", label: "Username" };
}

const TYPE_TONE: Record<IdentifierType, string> = {
  email: "text-accent border-accent/40 bg-accent/10",
  domain: "text-primary border-primary/40 bg-primary/10",
  username: "text-foreground border-border bg-surface-2",
  wallet: "text-warning border-warning/40 bg-warning/10",
  phone: "text-success border-success/40 bg-success/10",
  ip: "text-accent border-accent/40 bg-accent/10",
  mac: "text-muted-foreground border-border bg-surface-2",
  social: "text-foreground border-border bg-surface-2",
};

function New() {
  const nav = useNavigate();
  const create = useCreateInvestigation();
  const [name, setName] = useState("");
  const [severity, setSeverity] = useState<Severity>("high");
  const [seedType, setSeedType] = useState<IdentifierType>("email");
  const [isSeedTypeManuallySet, setIsSeedTypeManuallySet] = useState(false);
  const [seeds, setSeeds] = useState("");
  const [notes, setNotes] = useState("");

  const parsedSeeds = useMemo(
    () =>
      seeds
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((value) => ({ value, ...detectIdentifierType(value) })),
    [seeds],
  );

  const canSubmit = name.trim().length > 0 && parsedSeeds.length > 0 && !create.isPending;

  useEffect(() => {
    if (!isSeedTypeManuallySet && parsedSeeds.length > 0) {
      setSeedType(parsedSeeds[0].type);
    }
  }, [parsedSeeds, isSeedTypeManuallySet]);

  async function handleLaunch(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    const finalSeedType = isSeedTypeManuallySet ? seedType : parsedSeeds[0].type;

    try {
      const created = await create.mutate({
        name: name.trim(),
        target: parsedSeeds[0].value,
        severity,
        seedType: finalSeedType,
        seedIdentifiers: parsedSeeds.map((s) => s.value),
        notes: notes.trim() || undefined,
      });
      nav({ to: "/investigations/$id", params: { id: created.id } });
    } catch {
      // Error surfaced via create.error below.
    }
  }

  return (
    <AppShell
      title="New Investigation"
      subtitle="Define scope and seed identifiers for deterministic OSINT collection"
      actions={
        <Button asChild variant="ghost" size="sm" className="gap-1.5 text-xs font-mono rounded-[2px]">
          <Link to="/investigations">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Registry
          </Link>
        </Button>
      }
    >
      <form
        onSubmit={handleLaunch}
        className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-y-10 lg:gap-y-0"
      >
        {/* Left: Open-canvas intake fields */}
        <div className="space-y-6 lg:pr-10 lg:border-r lg:border-border">
          <div>
            <Label htmlFor="case-name" className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Investigation Title
            </Label>
            <Input
              id="case-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Domain Infrastructure Review — example.org"
              className="mt-2 h-11 bg-surface border-border text-sm rounded-[2px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <Label htmlFor="severity-select" className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Priority Level
              </Label>
              <Select value={severity} onValueChange={(v) => setSeverity(v as Severity)}>
                <SelectTrigger id="severity-select" className="mt-2 h-10 bg-surface border-border text-xs font-mono rounded-[2px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="seed-type-select" className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Primary Identifier Type
              </Label>
              <Select
                value={seedType}
                onValueChange={(v) => {
                  setSeedType(v as IdentifierType);
                  setIsSeedTypeManuallySet(true);
                }}
              >
                <SelectTrigger id="seed-type-select" className="mt-2 h-10 bg-surface border-border text-xs font-mono rounded-[2px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="domain">Domain</SelectItem>
                  <SelectItem value="username">Username</SelectItem>
                  <SelectItem value="wallet">Wallet (BTC / ETH / SOL)</SelectItem>
                  <SelectItem value="phone">Phone</SelectItem>
                  <SelectItem value="ip">IP Address</SelectItem>
                  <SelectItem value="mac">MAC / BSSID Address</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="seeds" className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Seed Identifiers (one per line)
            </Label>
            <Textarea
              id="seeds"
              rows={5}
              value={seeds}
              onChange={(e) => setSeeds(e.target.value)}
              placeholder={"j.doe@example.com\nexample.org\n8.8.8.8"}
              className="mt-2 bg-surface border-border font-mono text-xs p-3 rounded-[2px]"
            />
          </div>

          <div>
            <Label htmlFor="notes" className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Research Notes & Context (optional)
            </Label>
            <Textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Case scope, authorization notes, or reference IDs…"
              className="mt-2 bg-surface border-border text-sm p-3 rounded-[2px]"
            />
          </div>

          {create.error && (
            <div
              role="alert"
              className="text-xs font-mono text-destructive bg-destructive/10 border border-destructive/30 rounded-[2px] p-3"
            >
              {create.error.message}
            </div>
          )}

          <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs font-mono rounded-[2px]"
              onClick={() => nav({ to: "/investigations" })}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit}
              className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 font-mono text-xs h-10 px-5 rounded-[2px]"
            >
              {create.isPending ? "Creating…" : "Create Investigation"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Right: Live Parsed Seed Preview + Epistemic Posture */}
        <aside aria-label="Parsed identifier preview" className="lg:pl-10 space-y-8">
          <div>
            <div className="pb-3 border-b border-border flex items-baseline justify-between">
              <h2 className="font-display text-sm font-semibold text-foreground">
                Detected Identifiers
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {parsedSeeds.length} {parsedSeeds.length === 1 ? "seed" : "seeds"}
              </span>
            </div>

            {parsedSeeds.length === 0 ? (
              <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
                Enter one identifier per line on the left. IntelWeave classifies emails, domains, usernames, phone numbers, IPv4/IPv6 addresses, MAC/BSSID values, and BTC/ETH/SOL wallets automatically.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border/70">
                {parsedSeeds.map((item, idx) => (
                  <li key={`${item.value}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-foreground truncate" title={item.value}>
                      {item.value}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 px-2 py-0.5 rounded-[2px] border font-mono text-[11px] uppercase tracking-wider",
                        TYPE_TONE[item.type],
                      )}
                    >
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-6 border-t border-border space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <ShieldCheck className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
              Public-information-only posture
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Every connector runs independently against publicly accessible data. Failed or rate-limited sources are isolated and never invalidate completed observations.
            </p>
            <p className="text-[11px] font-mono text-muted-foreground">
              No mailbox login · No password checks · No private accounts
            </p>
          </div>
        </aside>
      </form>
    </AppShell>
  );
}
