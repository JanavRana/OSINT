import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  LayoutDashboard, Search, Network, UserSearch, Clock, FileText,
  Settings, Plus, Terminal, Shield, LogOut, Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/hooks/use-notifications";
import { useProfileSettings } from "@/hooks/use-settings";
import { NotificationsPanel } from "@/components/notifications-panel";
import { useConnectors, useInvestigations } from "@/hooks/use-osint-data";
import { useLogout, useCurrentUser } from "@/hooks/use-auth";
import { GlobalSearch } from "@/components/global-search";

const navGroups = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/investigations", label: "Investigations", icon: Search },
      { to: "/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    label: "Analysis",
    items: [
      { to: "/graph", label: "Graph View", icon: Network },
      { to: "/identity", label: "Identity Profile", icon: UserSearch },
      { to: "/timeline", label: "Timeline", icon: Clock },
    ],
  },
  {
    label: "System",
    items: [{ to: "/settings", label: "Settings", icon: Settings }],
  },
];

function ConnectorStatusSidebar() {
  const invRes = useInvestigations();
  const latest = invRes.data
    ? [...invRes.data].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )[0]
    : undefined;

  const connectorsRes = useConnectors(latest?.id);
  const connectors = latest ? (connectorsRes.data ?? []) : [];

  const isLoading = invRes.isLoading || (Boolean(latest?.id) && connectorsRes.isLoading);
  const hasError = Boolean(invRes.error || (latest?.id && connectorsRes.error));

  const succeeded = connectors.filter((c) => c.status === "success").length;
  const failed = connectors.filter((c) => c.status === "failed").length;
  const running = connectors.filter((c) => c.status === "running").length;
  const total = connectors.length;
  const pct = total === 0 ? 0 : Math.round((succeeded / total) * 100);

  let badgeLabel = "IDLE";
  let statusLabel = "No runs";
  let statusColor = "text-muted-foreground";
  let display = "No runs yet";
  let healthColor = "text-muted-foreground";
  let barColor = "oklch(0.68 0.18 230)";

  if (hasError) {
    badgeLabel = "ERROR";
    statusLabel = "UNAVAILABLE";
    statusColor = "text-destructive";
    display = "Status unavailable";
    healthColor = "text-destructive";
    barColor = "oklch(0.60 0.22 25)";
  } else if (isLoading) {
    badgeLabel = "SYNC";
    statusLabel = "CHECKING";
    statusColor = "text-muted-foreground";
    display = "Loading runs…";
    healthColor = "text-muted-foreground";
  } else if (total > 0) {
    badgeLabel = `${pct}%`;
    display = `${succeeded}/${total} connectors ok`;
    healthColor = pct === 100 ? "text-success" : pct >= 50 ? "text-warning" : "text-destructive";
    barColor = pct === 100 ? "oklch(0.70 0.18 148)" : pct >= 50 ? "oklch(0.76 0.16 78)" : "oklch(0.60 0.22 25)";
    if (running > 0) {
      statusLabel = `${running} RUNNING`;
      statusColor = "text-primary";
    } else if (failed > 0) {
      statusLabel = `${failed} FAILED`;
      statusColor = "text-destructive";
    } else {
      statusLabel = "LATEST OK";
      statusColor = "text-success";
    }
  }

  return (
    <div className="rounded-md border border-border/60 bg-surface-2/60 p-2.5 text-xs font-mono backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <Shield className="h-3 w-3 text-primary shrink-0" />
        <span className="text-muted-foreground/80 uppercase tracking-widest text-[9px]">Connectors</span>
        <span className={cn("ml-auto text-[10px] font-bold tabular-nums", healthColor)}>
          {badgeLabel}
        </span>
      </div>
      <div className="mt-2 h-px rounded-full overflow-hidden" style={{ background: "var(--track)" }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${hasError || isLoading || total === 0 ? 0 : pct}%`,
            background: barColor,
            boxShadow: !hasError && !isLoading && pct > 0 ? `0 0 6px ${barColor}` : "none",
          }}
        />
      </div>
      <div className="mt-1.5 text-[9px] text-muted-foreground/60 flex justify-between gap-2">
        <span className="truncate">{display}</span>
        <span className={cn("shrink-0 uppercase", statusColor)}>{statusLabel}</span>
      </div>
    </div>
  );
}

export function AppShell({ children, title, subtitle, actions }: {
  children: ReactNode; title?: string; subtitle?: ReactNode; actions?: ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { notifications, unreadCount, markAllRead, markRead } = useNotifications();
  const { profile } = useProfileSettings();

  const initials = profile.initials ||
    profile.fullName
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "AI";

  const logout = useLogout();
  const authUser = useCurrentUser();
  const displayName = authUser?.fullName || profile.fullName;
  const displayInitials = authUser
    ? authUser.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase() || "AI"
    : initials;
  const displayRole = authUser?.email || profile.role;

  return (
    <div className="min-h-screen w-full flex bg-background text-foreground text-sm">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-md focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>

      {/* Sonner toast container */}
      <Toaster richColors position="top-right" />

      {/* Sidebar */}
      <aside className="hidden md:flex w-56 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
        {/* Brand header */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-sidebar-border">
          <div className="h-6 w-6 rounded-[2px] grid place-items-center shrink-0 bg-primary text-primary-foreground font-mono font-bold text-[11px] tracking-tighter">
            IW
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-sm font-semibold tracking-tight text-sidebar-foreground">IntelWeave</span>
            <span className="text-[11px] font-mono text-muted-foreground mt-0.5">OSINT Dossier</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 space-y-4 overflow-y-auto" aria-label="Workspace navigation">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-0.5">
              <div className="px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                {group.label}
              </div>
              {group.items.map((n) => {
                const active = pathname === n.to || (n.to !== "/dashboard" && pathname.startsWith(n.to));
                const Icon = n.icon;
                return (
                  <Link
                    key={n.to}
                    to={n.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-[2px] px-2.5 py-1.5 text-xs transition-colors font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
                      active
                        ? "bg-primary/12 text-primary font-semibold border border-primary/30"
                        : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent border border-transparent",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 transition-colors",
                        active
                          ? "text-primary"
                          : group.label === "Analysis"
                            ? "text-muted-foreground group-hover:text-accent"
                            : "text-muted-foreground group-hover:text-sidebar-foreground",
                      )}
                    />
                    <span className="truncate">{n.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer connector status */}
        <div className="p-2 border-t border-border">
          <ConnectorStatusSidebar />
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header
          className="h-13 border-b border-border px-4 flex items-center gap-3 sticky top-0 z-30 backdrop-blur-md"
          style={{ background: "color-mix(in oklch, var(--color-surface) 88%, transparent)" }}
        >
          {/* Mobile navigation drawer trigger */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-64 p-0 bg-sidebar border-r border-sidebar-border flex flex-col gap-0"
            >
              <SheetTitle className="sr-only">Navigation menu</SheetTitle>
              <SheetDescription className="sr-only">
                Navigate between IntelWeave workspace sections or sign out.
              </SheetDescription>

              <div className="flex items-center gap-2.5 px-4 h-13 border-b border-sidebar-border shrink-0">
                <div
                  className="h-7 w-7 rounded-md grid place-items-center shrink-0 text-primary-foreground font-mono font-bold text-xs"
                  style={{
                    background: "linear-gradient(135deg, oklch(0.68 0.18 230) 0%, oklch(0.60 0.22 255) 100%)",
                    boxShadow: "0 0 12px oklch(0.68 0.18 230 / 0.4)",
                  }}
                >
                  <Terminal className="h-4 w-4" />
                </div>
                <div className="flex flex-col leading-none">
                  <span className="font-mono text-xs font-bold tracking-tight uppercase text-sidebar-foreground">INTELWEAVE</span>
                  <span className="text-[9px] font-mono tracking-widest text-muted-foreground/70 uppercase mt-0.5">OSINT Console</span>
                </div>
              </div>

              <nav className="flex-1 overflow-y-auto p-2 space-y-4" aria-label="Mobile navigation">
                {navGroups.map((group) => (
                  <div key={group.label} className="space-y-0.5">
                    <div className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      {group.label}
                    </div>
                    {group.items.map((n) => {
                      const active = pathname === n.to || (n.to !== "/dashboard" && pathname.startsWith(n.to));
                      const Icon = n.icon;
                      return (
                        <Link
                          key={n.to}
                          to={n.to}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            "group flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
                            active
                              ? "bg-primary/12 text-primary font-semibold border border-primary/25"
                              : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent border border-transparent",
                          )}
                        >
                          <Icon
                            aria-hidden="true"
                            className={cn(
                              "h-4 w-4 shrink-0",
                              active ? "text-primary" : "text-muted-foreground group-hover:text-sidebar-foreground",
                            )}
                          />
                          <span className="truncate">{n.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </nav>

              <div className="p-2 border-t border-border space-y-2 shrink-0">
                <div className="flex items-center gap-2.5 px-2 py-1.5">
                  <div className="h-8 w-8 rounded-sm bg-surface-3 border border-border grid place-items-center text-xs font-mono font-bold text-foreground shrink-0">
                    {displayInitials}
                  </div>
                  <div className="min-w-0 leading-tight">
                    <div className="text-xs font-medium text-foreground truncate">{displayName}</div>
                    <div className="text-[10px] font-mono text-muted-foreground truncate">{displayRole}</div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="w-full justify-start gap-2 text-xs h-9"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out
                </Button>
                <ConnectorStatusSidebar />
              </div>
            </SheetContent>
          </Sheet>

          <GlobalSearch />
          <div className="ml-auto flex items-center gap-2">
            <NotificationsPanel
              notifications={notifications}
              unreadCount={unreadCount}
              markAllRead={markAllRead}
              markRead={markRead}
            />
            {pathname !== "/dashboard" && pathname !== "/investigations/new" && (
              <Button asChild size="sm" className="h-8 gap-1.5 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 rounded-sm">
                <Link to="/investigations/new">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New Investigation
                </Link>
              </Button>
            )}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-border ml-1">
              <div className="h-7 w-7 rounded-sm bg-surface-3 border border-border grid place-items-center text-xs font-mono font-bold text-foreground">
                {displayInitials}
              </div>
              <div className="hidden lg:block leading-none">
                <div className="text-xs font-medium text-foreground">{displayName}</div>
                <div className="text-[11px] font-mono text-muted-foreground mt-0.5">{displayRole}</div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title="Sign out"
              aria-label="Sign out"
              onClick={logout}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hidden sm:flex"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </header>

        {/* Page title / actions bar */}
        {(title || actions) && (
          <div className="px-4 md:px-8 py-5 border-b border-border flex flex-wrap items-end justify-between gap-4 bg-background">
            <div className="min-w-0">
              {title && <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground font-display leading-tight">{title}</h1>}
              {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
        )}

        <main id="main-content" className="flex-1 min-w-0 px-4 md:px-8 py-6">{children}</main>
      </div>
    </div>
  );
}

