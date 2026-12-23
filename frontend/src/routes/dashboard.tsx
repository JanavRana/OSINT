import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { isAuthenticated } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Plus, Fingerprint, Network, FileText,
  CheckCircle2, XCircle, Clock3, Activity,
  Zap, TrendingUp, Search, Layers, GitMerge,
  ShieldCheck, ChevronRight,
} from "lucide-react";
import { AsyncBoundary, EmptyState, LoadingState } from "@/components/states";
import { StatCard } from "@/components/dashboard/stat-card";
import { SectionCard, ViewAllLink } from "@/components/section-card";
import { InvestigationRow } from "@/components/investigations/investigation-row";
import { TimelineFeedItem } from "@/components/timeline/timeline-feed-item";
import { StatusBadge } from "@/components/badges";
import {
  useDashboardStats,
  useInvestigations,
  useTimeline,
  useConnectors,
  useIdentifiers,
} from "@/hooks/use-osint-data";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { AsyncResource, Connector, Identifier, Investigation } from "@/types/domain";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/auth" });
  },
  head: () => ({
    meta: [
      { title: "Dashboard — IntelWeave" },
      { name: "description", content: "Overview of active investigations, connector health, and recent intelligence events." },
    ],
  }),
  component: Dashboard,
});

const quickActions = [
  { icon: Fingerprint, label: "Identity Profile", to: "/identity" as const, tone: "accent" as const },
  { icon: Network, label: "Graph View", to: "/graph" as const, tone: "primary" as const },
  { icon: Clock3, label: "Timeline", to: "/timeline" as const, tone: "primary" as const },
  { icon: FileText, label: "Reports", to: "/reports" as const, tone: "accent" as const },
];

function getMostRecentInvestigation(investigations: Investigation[] | undefined): Investigation | undefined {
  if (!investigations || investigations.length === 0) return undefined;
  return [...investigations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )[0];
}

// ─── Recent Timeline Events (case-scoped, honest empty/loading/error) ────────

function RecentTimelinePanel({ invRes }: { invRes: AsyncResource<Investigation[]> }) {
  const recent = getMostRecentInvestigation(invRes.data);
  const timelineRes = useTimeline(recent?.id);

  return (
    <Card className="p-4 border-border bg-surface rounded-md">
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border/60">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
          Recent Timeline Events
        </h3>
        {recent && (
          <Link
            to="/investigations/$id"
            params={{ id: recent.id }}
            className="text-[10px] font-mono text-muted-foreground hover:text-primary transition-colors truncate max-w-[140px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
            title={`View timeline for ${recent.name}`}
          >
            {recent.name}
          </Link>
        )}
      </div>
      <div className="mt-2 space-y-2.5">
        <AsyncBoundary
          resource={invRes}
          loading={<LoadingState className="py-6" title="Loading investigations…" />}
          errorTitle="Could not load timeline source"
          empty={
            <EmptyState
              title="No investigations yet"
              description="Start an investigation to capture dated timeline events."
              className="py-6"
            />
          }
          isEmpty={(list) => list.length === 0}
        >
          {() => (
            <AsyncBoundary
              resource={timelineRes}
              loading={<LoadingState className="py-6" title="Loading timeline events…" />}
              errorTitle="Could not load timeline events"
              empty={
                <EmptyState
                  title="No dated events"
                  description="This investigation has no timestamped observations yet."
                  className="py-6"
                />
              }
              isEmpty={(events) => events.length === 0}
            >
              {(events) => (
                <>
                  {events.slice(0, 4).map((e) => (
                    <TimelineFeedItem key={e.id} event={e} />
                  ))}
                </>
              )}
            </AsyncBoundary>
          )}
        </AsyncBoundary>
      </div>
    </Card>
  );
}

// ─── Deterministic Pipeline Overview ─────────────────────────────────────────

const VERIFIED_CONFIDENCE_THRESHOLD = 0.7;

function PipelineOverviewStrip({
  recent,
  connectorsRes,
  identifiersRes,
}: {
  recent: Investigation | undefined;
  connectorsRes: AsyncResource<Connector[]>;
  identifiersRes: AsyncResource<Identifier[]>;
}) {
  const connectors = recent && !connectorsRes.isLoading && !connectorsRes.error ? (connectorsRes.data ?? []) : [];
  const identifiers = recent && !identifiersRes.isLoading && !identifiersRes.error ? (identifiersRes.data ?? []) : [];

  const totalConn = connectors.length;
  const succeededConn = connectors.filter((c) => c.status === "success").length;
  const failedConn = connectors.filter((c) => c.status === "failed").length;

  const totalIds = identifiers.length;
  const highConfidence = identifiers.filter((i) => i.confidence >= VERIFIED_CONFIDENCE_THRESHOLD).length;
  const inferred = totalIds - highConfidence;

  const steps: Array<{
    key: string;
    label: string;
    desc: string;
    meta?: string;
    metaTone?: string;
    icon: typeof Search;
    to?: "/investigations/new" | "/investigations/$id" | "/graph" | "/reports";
    params?: { id: string };
  }> = [
    {
      key: "identifier",
      label: "Identifier",
      desc: "Seed input",
      meta: recent?.seedType ? recent.seedType.toUpperCase() : "9 types supported",
      metaTone: "text-muted-foreground",
      icon: Search,
      to: "/investigations/new",
    },
    {
      key: "connectors",
      label: "Connectors",
      desc: "Fault-isolated runs",
      meta:
        totalConn > 0
          ? failedConn > 0
            ? `${succeededConn}/${totalConn} ok · ${failedConn} isolated`
            : `${succeededConn}/${totalConn} ok`
          : "Independent sources",
      metaTone: totalConn > 0 ? (failedConn > 0 ? "text-warning" : "text-success") : "text-muted-foreground",
      icon: Activity,
      to: recent ? "/investigations/$id" : undefined,
      params: recent ? { id: recent.id } : undefined,
    },
    {
      key: "normalize",
      label: "Normalize",
      desc: "Common schema",
      meta: totalIds > 0 ? `${totalIds} ${totalIds === 1 ? "entity" : "entities"}` : "Structured facts",
      metaTone: totalIds > 0 ? "text-primary" : "text-muted-foreground",
      icon: Layers,
    },
    {
      key: "correlate",
      label: "Correlate",
      desc: "Rule-based scoring",
      meta:
        totalIds > 0
          ? `${highConfidence} high-conf · ${inferred} inferred`
          : "Traceable confidence",
      metaTone: totalIds > 0 ? (inferred > 0 ? "text-warning" : "text-success") : "text-muted-foreground",
      icon: GitMerge,
    },
    {
      key: "graph",
      label: "Graph / Timeline",
      desc: "Links & real dates",
      meta: "Explore evidence",
      metaTone: "text-muted-foreground",
      icon: Network,
      to: "/graph",
    },
    {
      key: "report",
      label: "PDF Report",
      desc: "Case documentation",
      meta: "Export artifact",
      metaTone: "text-muted-foreground",
      icon: FileText,
      to: "/reports",
    },
  ];

  return (
    <Card className="mt-4 p-4 border-border bg-surface rounded-md">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-border/60">
        <div className="min-w-0">
          <h2 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
            Investigation Pipeline
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Every fact traces to its source connector and deterministic confidence rule.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          {recent && (
            <Link
              to="/investigations/$id"
              params={{ id: recent.id }}
              className="text-muted-foreground hover:text-primary transition-colors truncate max-w-[180px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
              title={`Latest investigation: ${recent.name}`}
            >
              Latest: {recent.name}
            </Link>
          )}
          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border",
              failedConn > 0
                ? "border-warning/40 bg-warning/10 text-warning"
                : "border-border bg-surface-2 text-muted-foreground",
            )}
          >
            <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
            {failedConn > 0
              ? `Fault isolation active (${failedConn} isolated)`
              : "Per-connector fault isolation"}
          </span>
        </div>
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 border border-border divide-y sm:divide-y-0 sm:divide-x divide-border rounded-[2px] overflow-hidden" aria-label="OSINT investigation pipeline stages">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const body = (
            <div className="flex flex-col justify-between gap-3 h-full">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                  0{idx + 1}
                </span>
                <Icon className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-foreground truncate">{step.label}</div>
                <div className="text-xs text-muted-foreground truncate mt-0.5">{step.desc}</div>
              </div>
              {step.meta && (
                <div className={cn("text-[11px] font-mono truncate pt-2 border-t border-border/60", step.metaTone)}>
                  {step.meta}
                </div>
              )}
            </div>
          );

          return (
            <li key={step.key} className="min-w-0 bg-surface">
              {step.to === "/investigations/$id" && step.params ? (
                <Link
                  to="/investigations/$id"
                  params={step.params}
                  className="block h-full p-3.5 hover:bg-surface-2 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  {body}
                </Link>
              ) : step.to && step.to !== "/investigations/$id" ? (
                <Link
                  to={step.to}
                  className="block h-full p-3.5 hover:bg-surface-2 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  {body}
                </Link>
              ) : (
                <div className="h-full p-3.5 bg-surface-2/35">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

// ─── Connector Status Panel ──────────────────────────────────────────────────

function ConnectorStatusPanel({
  invRes,
  connectorsRes,
}: {
  invRes: AsyncResource<Investigation[]>;
  connectorsRes: AsyncResource<Connector[]>;
}) {
  const recent = getMostRecentInvestigation(invRes.data);

  return (
    <Card className="p-4 border-border bg-surface rounded-md">
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-border/60">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">Connector Status</h3>
        {recent && (
          <Link
            to="/investigations/$id"
            params={{ id: recent.id }}
            className="text-[10px] font-mono text-muted-foreground hover:text-primary transition-colors truncate max-w-[140px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
            title={`Open ${recent.name}`}
          >
            Target: {recent.name}
          </Link>
        )}
      </div>

      <AsyncBoundary
        resource={invRes}
        loading={<LoadingState className="py-6" title="Loading investigations…" />}
        errorTitle="Could not load investigations"
        empty={
          <EmptyState
            title="No investigations yet"
            description="Create an investigation to execute OSINT connectors."
            className="py-6"
          />
        }
        isEmpty={(list) => list.length === 0}
      >
        {() => (
          <AsyncBoundary
            resource={connectorsRes}
            loading={<LoadingState className="py-6" title="Loading connector results…" />}
            errorTitle="Could not load connector status"
            empty={
              <EmptyState
                title="No connector runs yet"
                description="Run this investigation to see connector results here."
                className="py-6"
              />
            }
            isEmpty={(list) => list.length === 0}
          >
            {(connectors) => {
              const success = connectors.filter((c) => c.status === "success").length;
              const failed = connectors.filter((c) => c.status === "failed").length;
              const running = connectors.filter((c) => c.status === "running").length;
              const queued = connectors.filter((c) => c.status === "queued").length;

              const stats = [
                { label: "SUCCESS", count: success, icon: CheckCircle2, color: "text-success" },
                { label: "RUNNING", count: running, icon: Activity, color: "text-primary" },
                { label: "FAILED", count: failed, icon: XCircle, color: "text-destructive" },
                { label: "QUEUED", count: queued, icon: Clock3, color: "text-muted-foreground" },
              ];

              return (
                <>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {stats.map((s) => {
                      const Icon = s.icon;
                      return (
                        <div key={s.label} className="flex items-center gap-2 p-2 rounded-sm bg-surface-2 border border-border">
                          <Icon className={cn("h-3.5 w-3.5 shrink-0", s.color)} />
                          <div>
                            <div className="text-sm font-mono font-bold text-foreground">{s.count}</div>
                            <div className="text-[9px] font-mono text-muted-foreground">{s.label}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {failed > 0 && (
                    <div
                      role="note"
                      className="mb-3 px-2.5 py-1.5 rounded-sm border border-destructive/30 bg-destructive/10 text-[11px] text-foreground"
                    >
                      {success > 0
                        ? `${failed} failed ${failed === 1 ? "source" : "sources"} isolated — ${success} completed ${success === 1 ? "source remains" : "sources remain"} valid.`
                        : `${failed} ${failed === 1 ? "source" : "sources"} failed — open the investigation to inspect errors.`}
                    </div>
                  )}

                  {/* Mini connector list */}
                  <div className="space-y-1 max-h-36 overflow-y-auto divide-y divide-border/30">
                    {connectors.slice(0, 6).map((c) => (
                      <div key={c.id} className="pt-1.5 first:pt-0">
                        <div className="flex items-center gap-2 text-xs">
                          <StatusBadge status={c.status} />
                          <span className="flex-1 truncate text-muted-foreground font-mono text-[11px]">{c.name}</span>
                          <span className="font-mono text-[10px] text-muted-foreground/70">{c.runtime}</span>
                        </div>
                        {c.status === "failed" && c.errorMessage && (
                          <p
                            className="mt-0.5 text-[10px] font-mono text-destructive/90 truncate"
                            title={c.errorMessage}
                          >
                            {c.errorMessage}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              );
            }}
          </AsyncBoundary>
        )}
      </AsyncBoundary>
    </Card>
  );
}

// ─── Execution Summary Panel ─────────────────────────────────────────────────

function ExecutionSummaryPanel({ invRes }: { invRes: AsyncResource<Investigation[]> }) {
  return (
    <Card className="p-4 border-border bg-surface rounded-md">
      <div className="flex items-center gap-2 pb-3 mb-3 border-b border-border/60">
        <Zap className="h-3.5 w-3.5 text-primary" />
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">Execution Summary</h3>
      </div>

      <AsyncBoundary
        resource={invRes}
        loading={<LoadingState className="py-6" title="Loading summary…" />}
        errorTitle="Could not load execution summary"
      >
        {(investigations) => {
          const completed = investigations.filter((i) => i.status === "completed").length;
          const active = investigations.filter((i) => i.status === "active").length;
          const pending = investigations.filter((i) => i.status === "pending").length;
          const failed = investigations.filter((i) => i.status === "failed").length;
          const inProgress = active + pending;
          const terminal = completed + failed;
          const reliabilityPct = terminal > 0 ? Math.round((completed / terminal) * 100) : null;

          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="text-muted-foreground">Case Completion Rate</span>
                <span
                  className={cn(
                    "font-bold tabular-nums",
                    reliabilityPct === null
                      ? "text-muted-foreground"
                      : reliabilityPct === 100
                        ? "text-success"
                        : reliabilityPct >= 50
                          ? "text-warning"
                          : "text-destructive",
                  )}
                >
                  {reliabilityPct === null ? "—" : `${reliabilityPct}%`}
                </span>
              </div>
              <Progress
                value={reliabilityPct ?? 0}
                aria-label="Case completion rate"
                className="h-1.5 bg-[var(--track)]"
              />
              <p className="text-[11px] font-mono text-muted-foreground">
                {terminal === 0
                  ? "No completed or failed investigations yet."
                  : `${completed} of ${terminal} finished ${terminal === 1 ? "run" : "runs"} completed`}
              </p>
              <div className="grid grid-cols-3 gap-2 mt-3 font-mono">
                {[
                  { label: "IN PROGRESS", value: inProgress, color: "text-primary" },
                  { label: "COMPLETED", value: completed, color: "text-success" },
                  { label: "FAILED", value: failed, color: "text-destructive" },
                ].map((s) => (
                  <div key={s.label} className="text-center p-2 rounded-sm bg-surface-2 border border-border">
                    <div className={cn("text-base font-bold tabular-nums", s.color)}>{s.value}</div>
                    <div className="text-[9px] text-muted-foreground">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        }}
      </AsyncBoundary>
    </Card>
  );
}

// ─── Activity Feed ───────────────────────────────────────────────────────────

function ActivityFeedPanel({ invRes }: { invRes: AsyncResource<Investigation[]> }) {
  return (
    <Card className="p-4 border-border bg-surface rounded-md">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/60">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-3.5 w-3.5 text-accent" />
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">Recent Activity Log</h3>
        </div>
        <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground">
          Latest 6
        </span>
      </div>

      <AsyncBoundary
        resource={invRes}
        loading={<LoadingState className="py-6" title="Loading activity…" />}
        errorTitle="Could not load recent activity"
        empty={
          <EmptyState
            title="No activity yet"
            description="Start an investigation to see activity."
            className="py-6"
          />
        }
        isEmpty={(list) => list.length === 0}
      >
        {(investigations) => {
          const recent = [...investigations]
            .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
            .slice(0, 6);

          return (
            <div className="space-y-1.5">
              {recent.map((inv) => (
                <Link
                  key={inv.id}
                  to="/investigations/$id"
                  params={{ id: inv.id }}
                  className="flex items-center gap-2.5 p-2 rounded-sm bg-surface-2/40 hover:bg-surface-3 transition border border-border/40 group"
                >
                  <StatusBadge status={inv.status} />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium truncate group-hover:text-primary transition-colors text-foreground">
                      {inv.name}
                    </div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate">{inv.target || "—"}</div>
                  </div>
                  <time className="text-[10px] font-mono text-muted-foreground shrink-0">
                    {fmtDate(inv.updatedAt)}
                  </time>
                </Link>
              ))}
            </div>
          );
        }}
      </AsyncBoundary>
    </Card>
  );
}

// ─── Dashboard page ──────────────────────────────────────────────────────────

function Dashboard() {
  const statsRes = useDashboardStats();
  const invRes = useInvestigations();
  const recent = getMostRecentInvestigation(invRes.data);
  const connectorsRes = useConnectors(recent?.id);
  const identifiersRes = useIdentifiers(recent?.id);

  return (
    <AppShell
      title="Dashboard"
      subtitle="Workspace summary and latest deterministic OSINT investigation"
      actions={
        <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 text-xs font-medium rounded-sm">
          <Link to="/investigations/new">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New Investigation
          </Link>
        </Button>
      }
    >
      {/* Workspace summary strip: single flat hairline-divided ledger (zero SaaS KPI cards) */}
      <AsyncBoundary resource={statsRes}>
        {(stats) => (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-border bg-surface divide-y sm:divide-y-0 sm:divide-x divide-border rounded-md overflow-hidden">
            {stats.map((s) => (
              <StatCard key={s.label} stat={s} />
            ))}
          </div>
        )}
      </AsyncBoundary>

      {/* Deterministic pipeline overview */}
      <PipelineOverviewStrip
        recent={recent}
        connectorsRes={connectorsRes}
        identifiersRes={identifiersRes}
      />

      {/* Main content grid: Recent Investigations + Case-scoped Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 mt-4">
        <SectionCard
          title="Recent Investigations"
          subtitle="Sorted by latest update"
          className="xl:col-span-2"
          action={<ViewAllLink to="/investigations" />}
        >
          <AsyncBoundary
            resource={invRes}
            isEmpty={(list) => list.length === 0}
            empty={
              <EmptyState
                title="No investigations yet"
                description="Submit a username, email, domain, IP, or wallet to run your first deterministic pipeline."
                action={
                  <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 text-xs">
                    <Link to="/investigations/new">
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Start Investigation
                    </Link>
                  </Button>
                }
              />
            }
          >
            {(list) => {
              const sorted = [...list].sort(
                (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
              );
              return (
                <div className="space-y-1.5">
                  {sorted.slice(0, 5).map((inv) => (
                    <InvestigationRow key={inv.id} investigation={inv} />
                  ))}
                </div>
              );
            }}
          </AsyncBoundary>
        </SectionCard>

        <RecentTimelinePanel invRes={invRes} />
      </div>

      {/* Bottom row: Connector status (latest case) + Case completion summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
        <ConnectorStatusPanel invRes={invRes} connectorsRes={connectorsRes} />
        <ExecutionSummaryPanel invRes={invRes} />
      </div>
    </AppShell>
  );
}

