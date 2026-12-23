import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  useNotificationPrefs,
  useThemeSettings,
} from "@/hooks/use-settings";
import { getUser } from "@/lib/auth";
import { Palette, User, Bell, Check, Sun, Moon, Mail, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — IntelWeave" }] }),
  component: Settings,
});

const themePresets: ReadonlyArray<{ name: string; primary: string; accent: string }> = [
  { name: "Archival Brass", primary: "oklch(0.76 0.155 68)", accent: "oklch(0.70 0.11 200)" },
  { name: "Steel Teal", primary: "oklch(0.70 0.11 200)", accent: "oklch(0.76 0.155 68)" },
  { name: "Botanical Green", primary: "oklch(0.70 0.14 155)", accent: "oklch(0.70 0.11 200)" },
  { name: "Vermilion Ink", primary: "oklch(0.63 0.19 25)", accent: "oklch(0.76 0.155 68)" },
];

function ProfileSection() {
  const user = getUser();

  return (
    <Card className="p-4 border-border bg-surface rounded-md">
      <div className="flex items-center gap-2 pb-2 border-b border-border/60 mb-3">
        <User className="h-4 w-4 text-primary" aria-hidden="true" />
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">Analyst Credentials</h3>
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
    </Card>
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
    <Card className="p-4 border-border bg-surface rounded-md">
      <div className="flex items-center gap-2 pb-2 border-b border-border/60 mb-3">
        <Palette className="h-4 w-4 text-primary" aria-hidden="true" />
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">Console Theme & Accent</h3>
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
          {themePresets.map(({ name, primary, accent }) => {
            const active = theme.preset === name;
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
                  <span className="h-2.5 w-2.5 rounded-full border border-border/50" style={{ background: primary }} />
                  <span className="h-2.5 w-2.5 rounded-full border border-border/50" style={{ background: accent }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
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
    <Card className="p-4 border-border bg-surface rounded-md">
      <div className="flex items-center gap-2 pb-2 border-b border-border/60 mb-3">
        <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">Notification Preferences</h3>
      </div>
      
      <div className="flex items-center justify-between p-3 rounded-sm bg-surface-2 border border-border">
        <div>
          <div className="text-xs font-semibold text-foreground font-sans">In-App Investigation Notifications</div>
          <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
            Show local in-app updates when investigation actions complete or fail
          </div>
        </div>
        <Switch
          checked={prefs.investigationUpdates}
          onCheckedChange={handleToggle}
          aria-label="Toggle in-app notifications"
        />
      </div>
    </Card>
  );
}

function Settings() {
  return (
    <AppShell 
      title="Settings" 
      subtitle="Account details, workspace theme, and in-app notification preferences"
    >
      <div className="max-w-3xl space-y-3">
        <ProfileSection />
        <AppearanceSection />
        <NotificationsSection />
      </div>
    </AppShell>
  );
}

