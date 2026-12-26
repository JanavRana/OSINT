import { createFileRoute, Link } from "@tanstack/react-router";
import { isAuthenticated } from "@/lib/auth";
import { redirectToAuthModal } from "@/lib/auth-redirect";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  Plus,
  ArrowUpRight,
  ShieldCheck,
  Search,
  Activity,
  Layers,
  GitMerge,
  Network,
  FileText,
} from "lucide-react";
import { AsyncBoundary, EmptyState, LoadingState } from "@/components/states";
import { TimelineFeedItem } from "@/components/timeline/timeline-feed-item";
import { StatusBadge } from "@/components/badges";
import {
  useInvestigations,
  useTimeline,
  useConnectors,
  useIdentifiers,
} from "@/hooks/use-osint-data";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { AsyncResource, Connector, Identifier, Investigation } from "@/types/domain";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) redirectToAuthModal(location);
  },
  head: () => ({
    meta: [
      { title: "Dashboard — IntelWeave" },
      {
        name: "description",
        content: "Asymmetric OSINT investigation desk with deterministic pipeline provenance and real-time case status.",
      },
    ],
  }),
  component: Dashboard,
});

const VERIFIED_CONFIDENCE_THRESHOLD = 0.7;

function formatShortId(id: string): string {
  if (/^INV-\d+$/i.test(id)) return id.toUpperCase();
  return id.replace(/-/g, "").slice(0, 6).toUpperCase();
}

function getMostRecentInvestigation(investigations: Investigation[] | undefined): Investigation | undefined {
  if (!investigations || investigations.length === 0) return undefined;
  return [...investigations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )[0];
}

// ─── Band 1: Open-Canvas Workspace Pulse (replaces 4 KPI cards) ──────────────

function WorkspacePulse({ invRes }: { invRes: AsyncResource<Investigation[]> }) {
  return (
    <section
      aria-label="Workspace overview"
      className="pb-8 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-6"
    >
      <AsyncBoundary
        resource={invRes}
        loading={<LoadingState className="py-4" title="Loading workspace…" />}
        errorTitle="Could not load workspace summary"
      >
        {(investigations) => {
          const total = investigations.length;
          const completed = investigations.filter((i) => i.status === "completed").length;
          const inProgress = investigations.filter(
            (i) => i.status === "active" || i.status === "pending",
          ).length;
          const failed = investigations.filter((i) => i.status === "failed").length;

          const completedPct = total > 0 ? (completed / total) * 100 : 0;
          const inProgressPct = total > 0 ? (inProgress / total) * 100 : 0;
          const failedPct = total > 0 ? (failed / total) * 100 : 0;

          return (
            <>
              <div className="min-w-0">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-[44px] sm:text-[54px] font-display font-semibold tracking-[-0.045em] leading-[0.95] tabular-nums text-foreground">
                    {total}
                  </span>
                  <span className="text-xl sm:text-2xl font-display font-normal tracking-[-0.02em] text-muted-foreground">
                    {total === 1 ? "investigation on record" : "investigations on record"}
                  </span>
                </div>
                <p className="mt-2.5 text-sm text-muted-foreground max-w-xl">
                  {total === 0
                    ? "Submit a seed identifier to execute fault-isolated OSINT connectors and build a traceable dossier."
                    : "Deterministic evidence pipeline — every normalized observation traces to its source connector and confidence rule."}
                </p>
              </div>

              {/* Segmented proportional ratio bar + inline counts */}
              <div className="w-full lg:w-[380px] shrink-0">
                <div
                  className="flex h-[5px] w-full overflow-hidden rounded-[1px] bg-[var(--track)] gap-[2px]"
                  role="img"
                  aria-label={`${completed} completed, ${inProgress} in progress, ${failed} failed`}
                >
                  {completedPct > 0 && (
                    <div
                      className="h-full bg-success transition-all duration-500"
                      style={{ width: `${completedPct}%` }}
                    />
                  )}
                  {inProgressPct > 0 && (
                    <div
                      className="h-full bg-primary transition-all duration-500"
                      style={{ width: `${inProgressPct}%` }}
                    />
                  )}
                  {failedPct > 0 && (
                    <div
                      className="h-full bg-destructive transition-all duration-500"
                      style={{ width: `${failedPct}%` }}
                    />
                  )}
                </div>

                <dl className="mt-3 flex items-center justify-between gap-4 font-mono text-xs tabular-nums">
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Completed
                    </dt>
                    <dd className={cn("mt-0.5 text-base font-semibold", completed > 0 ? "text-success" : "text-foreground")}>
                      {completed}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      In Progress
                    </dt>
                    <dd className={cn("mt-0.5 text-base font-semibold", inProgress > 0 ? "text-primary" : "text-foreground")}>
                      {inProgress}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Failed
                    </dt>
                    <dd className={cn("mt-0.5 text-base font-semibold", failed > 0 ? "text-destructive" : "text-foreground")}>
                      {failed}
                    </dd>
                  </div>
                </dl>
              </div>
            </>
          );
        }}
      </AsyncBoundary>
    </section>
  );
}

// ─── Left Column: Hairline-Ruled Investigation Ledger ────────────────────────

function InvestigationLedger({ invRes }: { invRes: AsyncResource<Investigation[]> }) {
  return (
    <section aria-label="Recent investigations" className="min-w-0">
      <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-border">
        <h2 className="font-display text-sm font-semibold tracking-tight text-foreground">
          Case Ledger
        </h2>
        <Link
          to="/investigations"
          className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
        >
          View all <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <AsyncBoundary
        resource={invRes}
        loading={<LoadingState className="py-16" title="Loading case ledger…" />}
        errorTitle="Could not load investigations"
        isEmpty={(list) => list.length === 0}
        empty={
          <EmptyState
            className="py-20"
            title="No investigations yet"
            description="Submit a username, email, phone, domain, IP, MAC, or crypto wallet to begin your first investigation."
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
            <ul className="divide-y divide-border" aria-label="Most recently updated investigations">
              {sorted.slice(0, 8).map((inv) => {
                const shortId = formatShortId(inv.id);
                return (
                  <li key={inv.id}>
                    <Link
                      to="/investigations/$id"
                      params={{ id: inv.id }}
                      className="group grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[72px_minmax(0,1fr)_104px_auto] items-center gap-x-4 gap-y-2 py-4 px-2 -mx-2 hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary"
                    >
                      {/* Short ID */}
                      <span
                        className="hidden sm:block font-mono text-[11px] font-medium tabular-nums text-muted-foreground group-hover:text-primary transition-colors"
                        title={`Investigation ID: ${inv.id}`}
                      >
                        {shortId}
                      </span>

                      {/* Title + target */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-display text-[15px] font-medium text-foreground group-hover:text-primary transition-colors truncate">
                            {inv.name}
                          </span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:text-primary transition-all shrink-0"
                            aria-hidden="true"
                          />
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs font-mono text-muted-foreground min-w-0">
                          <span className="truncate">{inv.target || "—"}</span>
                          <span className="hidden md:inline shrink-0 opacity-40">·</span>
                          <time className="hidden md:inline shrink-0 tabular-nums">
                            {fmtDate(inv.updatedAt)}
                          </time>
                        </div>
                      </div>

                      {/* Hairline progress meter */}
                      <div className="hidden sm:flex items-center gap-2 justify-end">
                        <div
                          className="h-[2px] w-14 bg-[var(--track)] overflow-hidden"
                          role="progressbar"
                          aria-label={`${inv.name} progress`}
                          aria-valuenow={inv.progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className={cn(
                              "h-full transition-all",
                              inv.status === "failed"
                                ? "bg-destructive"
                                : inv.status === "completed"
                                  ? "bg-success"
                                  : "bg-primary",
                            )}
                            style={{ width: `${inv.progress}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground w-8 text-right">
                          {inv.progress}%
                        </span>
                      </div>

                      {/* Status stamp */}
                      <div className="justify-self-end">
                        <StatusBadge status={inv.status} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </AsyncBoundary>
    </section>
  );
}

// ─── Right Rail: Vertical Forensic Pipeline Spine & Latest Case Evidence ─────

function LatestCaseRail({
  recent,
  invRes,
  connectorsRes,
  identifiersRes,
}: {
  recent: Investigation | undefined;
  invRes: AsyncResource<Investigation[]>;
  connectorsRes: AsyncResource<Connector[]>;
  identifiersRes: AsyncResource<Identifier[]>;
}) {
  const timelineRes = useTimeline(recent?.id);

  const connectors =
    recent && !connectorsRes.isLoading && !connectorsRes.error ? (connectorsRes.data ?? []) : [];
  const identifiers =
    recent && !identifiersRes.isLoading && !identifiersRes.error ? (identifiersRes.data ?? []) : [];

  const totalConn = connectors.length;
  const succeededConn = connectors.filter((c) => c.status === "success").length;
  const runningConn = connectors.filter((c) => c.status === "running").length;
  const failedConn = connectors.filter((c) => c.status === "failed").length;
  const queuedConn = connectors.filter((c) => c.status === "queued").length;

  const totalIds = identifiers.length;
  const verifiedCount = identifiers.filter((i) => i.confidence >= VERIFIED_CONFIDENCE_THRESHOLD).length;
  const inferredCount = totalIds - verifiedCount;
  const verifiedPct = totalIds > 0 ? (verifiedCount / totalIds) * 100 : 0;

  const spineSteps: Array<{
    num: string;
    label: string;
    detail: string;
    nodeClass: string;
    icon: typeof Search;
    to?: "/investigations/new" | "/investigations/$id" | "/graph" | "/reports";
    params?: { id: string };
    extra?: React.ReactNode;
  }> = [
    {
      num: "01",
      label: "Identifier",
      detail: recent?.seedType ? `Seed: ${recent.seedType.toUpperCase()}` : "9 supported identifier types",
      nodeClass: "border-foreground/50 bg-background text-foreground",
      icon: Search,
      to: "/investigations/new",
    },
    {
      num: "02",
      label: "Connectors",
      detail:
        totalConn > 0
          ? failedConn > 0
            ? `${succeededConn}/${totalConn} succeeded · ${failedConn} isolated`
            : `${succeededConn}/${totalConn} succeeded`
          : "Independent fault-isolated execution",
      nodeClass:
        totalConn > 0
          ? failedConn > 0
            ? "border-warning bg-warning/15 text-warning"
            : "border-success bg-success/15 text-success"
          : "border-accent bg-accent/10 text-accent",
      icon: Activity,
      to: recent ? "/investigations/$id" : undefined,
      params: recent ? { id: recent.id } : undefined,
      extra:
        totalConn > 0 ? (
          <div className="mt-2.5">
            <div className="flex h-[4px] w-full overflow-hidden bg-[var(--track)] gap-[2px]">
              {succeededConn > 0 && (
                <div className="bg-success" style={{ width: `${(succeededConn / totalConn) * 100}%` }} />
              )}
              {runningConn > 0 && (
                <div className="bg-primary" style={{ width: `${(runningConn / totalConn) * 100}%` }} />
              )}
              {queuedConn > 0 && (
                <div className="bg-muted-foreground/50" style={{ width: `${(queuedConn / totalConn) * 100}%` }} />
              )}
              {failedConn > 0 && (
                <div className="bg-destructive" style={{ width: `${(failedConn / totalConn) * 100}%` }} />
              )}
            </div>
            {failedConn > 0 && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-mono text-warning">
                <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                {failedConn} failed {failedConn === 1 ? "source" : "sources"} isolated from case results
              </p>
            )}
          </div>
        ) : undefined,
    },
    {
      num: "03",
      label: "Normalize",
      detail: totalIds > 0 ? `${totalIds} normalized ${totalIds === 1 ? "entity" : "entities"}` : "Common fact schema",
      nodeClass: totalIds > 0 ? "border-accent bg-accent/15 text-accent" : "border-border bg-background text-muted-foreground",
      icon: Layers,
    },
    {
      num: "04",
      label: "Correlate",
      detail:
        totalIds > 0
          ? `${verifiedCount} high-conf (≥70%) · ${inferredCount} inferred`
          : "Rule-based deterministic scoring",
      nodeClass: totalIds > 0 ? "border-primary bg-primary/15 text-primary" : "border-border bg-background text-muted-foreground",
      icon: GitMerge,
      extra:
        totalIds > 0 ? (
          <div className="mt-2.5 flex items-center gap-2">
            <div className="relative h-[4px] flex-1 bg-[var(--track)] overflow-visible flex">
              <div className="bg-success h-full" style={{ width: `${verifiedPct}%` }} />
              <div className="bg-warning h-full" style={{ width: `${100 - verifiedPct}%` }} />
            </div>
            <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
              {Math.round(verifiedPct)}%
            </span>
          </div>
        ) : undefined,
    },
    {
      num: "05",
      label: "Graph / Timeline",
      detail: "Relationships & observed dates",
      nodeClass: "border-primary/60 bg-background text-primary",
      icon: Network,
      to: "/graph",
    },
    {
      num: "06",
      label: "PDF Report",
      detail: "Exportable case dossier",
      nodeClass: "border-success/60 bg-background text-success",
      icon: FileText,
      to: "/reports",
    },
  ];

  return (
    <aside aria-label="Latest investigation pipeline and evidence" className="min-w-0 lg:pl-8">
      {/* Rail Header */}
      <div className="pb-4 border-b border-border">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
          {recent ? "Active Focus · Latest Case" : "Deterministic Pipeline"}
        </div>
        {recent ? (
          <Link
            to="/investigations/$id"
            params={{ id: recent.id }}
            className="mt-1 group inline-flex items-baseline gap-2 max-w-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
          >
            <h2 className="font-display text-xl font-semibold tracking-tight text-foreground group-hover:text-primary transition-colors truncate">
              {recent.name}
            </h2>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" aria-hidden="true" />
          </Link>
        ) : (
          <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-foreground">
            Chain of Evidence
          </h2>
        )}
      </div>

      {/* Vertical Forensic Spine Visualization */}
      <ol className="relative mt-5 space-y-5" aria-label="Investigation pipeline stages">
        {/* Continuous vertical hairline track */}
        <span
          aria-hidden="true"
          className="absolute left-[13px] top-3 bottom-3 w-px bg-border pointer-events-none"
        />
        {spineSteps.map((step) => {
          const Icon = step.icon;
          const content = (
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                  {step.label}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {step.num}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-mono text-muted-foreground truncate">
                {step.detail}
              </p>
              {step.extra}
            </div>
          );

          return (
            <li key={step.num} className="relative flex items-start gap-3.5">
              <div
                aria-hidden="true"
                className={cn(
                  "relative z-10 h-7 w-7 rounded-[2px] border grid place-items-center shrink-0 mt-0.5",
                  step.nodeClass,
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
              {step.to === "/investigations/$id" && step.params ? (
                <Link
                  to="/investigations/$id"
                  params={step.params}
                  className="group min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
                >
                  {content}
                </Link>
              ) : step.to && step.to !== "/investigations/$id" ? (
                <Link
                  to={step.to}
                  className="group min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
                >
                  {content}
                </Link>
              ) : (
                content
              )}
            </li>
          );
        })}
      </ol>

      {/* Connector diagnostics (only when latest case has failed or running items) */}
      {recent && connectors.length > 0 && (
        <div className="mt-8 pt-6 border-t border-border">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
              Latest Connector Runs
            </h3>
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {succeededConn}/{totalConn} ok
            </span>
          </div>
          <ul className="divide-y divide-border/60">
            {connectors.slice(0, 5).map((c) => (
              <li key={c.id} className="py-2 first:pt-0">
                <div className="flex items-center gap-2 text-xs">
                  <StatusBadge status={c.status} />
                  <span className="flex-1 truncate font-mono text-[11px] text-foreground">
                    {c.name}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {c.runtime}
                  </span>
                </div>
                {c.status === "failed" && c.errorMessage && (
                  <p
                    className="mt-1 text-[11px] font-mono text-destructive truncate"
                    title={c.errorMessage}
                  >
                    {c.errorMessage}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Case-scoped dated observations */}
      <div className="mt-8 pt-6 border-t border-border">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
            Dated Observations
          </h3>
          {recent && (
            <Link
              to="/timeline"
              className="font-mono text-[11px] text-muted-foreground hover:text-primary transition-colors"
            >
              Timeline →
            </Link>
          )}
        </div>
        <AsyncBoundary
          resource={invRes}
          loading={<LoadingState className="py-4" title="Loading…" />}
          errorTitle="Could not load observations"
          isEmpty={(list) => list.length === 0}
          empty={
            <p className="text-xs text-muted-foreground">
              No investigations yet — timestamps appear after connector execution.
            </p>
          }
        >
          {() => (
            <AsyncBoundary
              resource={timelineRes}
              loading={<LoadingState className="py-4" title="Loading dated events…" />}
              errorTitle="Could not load timeline events"
              isEmpty={(events) => events.length === 0}
              empty={
                <p className="text-xs text-muted-foreground">
                  No dated observations recorded for this case yet.
                </p>
              }
            >
              {(events) => (
                <div className="space-y-3">
                  {events.slice(0, 4).map((e) => (
                    <TimelineFeedItem key={e.id} event={e} />
                  ))}
                </div>
              )}
            </AsyncBoundary>
          )}
        </AsyncBoundary>
      </div>
    </aside>
  );
}

// ─── Dashboard Page ──────────────────────────────────────────────────────────

function Dashboard() {
  const invRes = useInvestigations();
  const recent = getMostRecentInvestigation(invRes.data);
  const connectorsRes = useConnectors(recent?.id);
  const identifiersRes = useIdentifiers(recent?.id);

  return (
    <AppShell
      title="Dashboard"
      subtitle="Open-source investigation workspace"
      actions={
        <Button
          asChild
          size="sm"
          className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 text-xs font-medium rounded-[2px]"
        >
          <Link to="/investigations/new">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New Investigation
          </Link>
        </Button>
      }
    >
      <WorkspacePulse invRes={invRes} />

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-y-10 lg:gap-y-0">
        <div className="min-w-0 lg:pr-8 lg:border-r lg:border-border">
          <InvestigationLedger invRes={invRes} />
        </div>
        <LatestCaseRail
          recent={recent}
          invRes={invRes}
          connectorsRes={connectorsRes}
          identifiersRes={identifiersRes}
        />
      </div>
    </AppShell>
  );
}
