import { useState, useEffect, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Mail, Target, Fingerprint, Activity, Inbox, Link2 } from "lucide-react";
import { AsyncBoundary, EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/badges";
import { formatConfidencePercent } from "@/components/confidence-bar";
import { useInvestigations } from "@/hooks/use-osint-data";
import { getUser, isAuthenticated } from "@/lib/auth";
import { redirectToAuthModal } from "@/lib/auth-redirect";
import { getDataProvider } from "@/lib/api/data-provider";
import { cn } from "@/lib/utils";
import { Identifier } from "@/types/domain";
import { ReconstructedProfileCard } from "@/components/ui/website-profile-card";

export const Route = createFileRoute("/identity")({
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) redirectToAuthModal(location);
  },
  head: () => ({ meta: [{ title: "Identity Profile — IntelWeave" }] }),
  component: Identity,
});

function Identity() {
  const invRes = useInvestigations();
  const user = getUser();

  const [identifiers, setIdentifiers] = useState<Identifier[]>([]);
  const [loadingIds, setLoadingIds] = useState(false);

  useEffect(() => {
    if (invRes.data && invRes.data.length > 0) {
      let cancelled = false;
      setLoadingIds(true);
      
      const fetchAll = async () => {
        try {
          const provider = getDataProvider();
          const recentInvs = invRes.data?.slice(0, 10) || [];
          const allIds = await Promise.all(
            recentInvs.map(inv => provider.listIdentifiers(inv.id).catch(() => []))
          );
          if (!cancelled) {
            setIdentifiers(allIds.flat());
            setLoadingIds(false);
          }
        } catch (e) {
          if (!cancelled) setLoadingIds(false);
        }
      };
      
      fetchAll();
      return () => { cancelled = true; };
    }
  }, [invRes.data]);

  const uniqueIdTypes = new Set(identifiers.map(i => i.type)).size;
  const avgConfidence = useMemo(() => {
    if (identifiers.length === 0) return 0;
    const total = identifiers.reduce((acc, curr) => acc + formatConfidencePercent(curr.confidence), 0);
    return Math.round(total / identifiers.length);
  }, [identifiers]);

  const identifierTypes = useMemo(() => {
    return identifiers.reduce((acc, curr) => {
      acc[curr.type] = (acc[curr.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }, [identifiers]);

  return (
    <AppShell
      title="Identity Profile"
      subtitle="Authenticated analyst record and discovered public profiles"
    >
      <AsyncBoundary resource={invRes}>
        {(investigations) => (
          <>
            {/* Open-canvas identity masthead */}
            <section className="pb-8 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="flex items-center gap-4 min-w-0">
                <div className="h-14 w-14 rounded-[2px] bg-primary/12 border border-primary/30 grid place-items-center text-2xl font-mono font-semibold text-primary shrink-0">
                  {user?.email ? user.email[0].toUpperCase() : "A"}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] uppercase font-mono tracking-wider text-muted-foreground">
                    Investigator Record
                  </div>
                  <h2 className="text-2xl font-display font-semibold tracking-tight text-foreground truncate">
                    {user?.fullName || "Authenticated Investigator"}
                  </h2>
                  {user?.email && (
                    <div className="text-xs text-muted-foreground font-mono mt-0.5 flex items-center gap-1.5">
                      <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{user.email}</span>
                    </div>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-3 divide-x divide-border border border-border bg-surface rounded-[2px] font-mono">
                <div className="px-4 py-2.5">
                  <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Cases</dt>
                  <dd className="mt-0.5 text-xl font-semibold tabular-nums text-foreground">
                    {investigations.length}
                  </dd>
                </div>
                <div className="px-4 py-2.5">
                  <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Entities</dt>
                  <dd className="mt-0.5 text-xl font-semibold tabular-nums text-accent">
                    {loadingIds ? "…" : identifiers.length}
                  </dd>
                </div>
                <div className="px-4 py-2.5">
                  <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Avg Conf</dt>
                  <dd className={cn("mt-0.5 text-xl font-semibold tabular-nums", avgConfidence >= 70 ? "text-success" : "text-foreground")}>
                    {loadingIds ? "…" : `${avgConfidence}%`}
                  </dd>
                </div>
              </dl>
            </section>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-y-8 lg:gap-y-0">
              <div className="lg:pr-8 lg:border-r lg:border-border min-w-0">
                <div className="flex items-center gap-2 pb-3 border-b border-border">
                  <Activity className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <h3 className="font-display text-sm font-semibold text-foreground">Assigned Investigations</h3>
                </div>

                {investigations.length === 0 ? (
                  <EmptyState
                    className="py-12"
                    icon={<Inbox className="h-4 w-4" aria-hidden="true" />}
                    title="No investigations assigned"
                    description="Create an investigation to inspect discovered identity profiles here."
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {investigations.slice(0, 6).map((inv) => (
                      <li key={inv.id}>
                        <Link
                          to="/investigations/$id"
                          params={{ id: inv.id }}
                          className="group flex items-center justify-between gap-4 py-3.5 hover:bg-surface px-2 -mx-2 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary"
                        >
                          <div className="min-w-0">
                            <h4 className="font-display text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                              {inv.name}
                            </h4>
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                              <Target className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">{inv.target || "—"}</span>
                            </div>
                          </div>
                          <StatusBadge status={inv.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="lg:pl-8">
                <div className="flex items-center gap-2 pb-3 border-b border-border">
                  <Fingerprint className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <h3 className="font-display text-sm font-semibold text-foreground">Entity Type Breakdown</h3>
                </div>

                <Card className="p-4 border-border bg-surface rounded-md">
                  {loadingIds ? (
                    <div className="text-xs font-mono text-muted-foreground text-center py-4">
                      Loading telemetry metrics...
                    </div>
                  ) : identifiers.length === 0 ? (
                    <div className="text-xs font-mono text-muted-foreground text-center py-4">
                      No entity identifiers gathered.
                    </div>
                  ) : (
                    <div className="space-y-3 font-mono text-xs">
                      <div className="flex justify-between items-center pb-2 border-b border-border/40">
                        <span className="text-muted-foreground">Discovered Identifiers</span>
                        <span className="font-bold text-foreground">{identifiers.length}</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b border-border/40">
                        <span className="text-muted-foreground">Distinct Entity Types</span>
                        <span className="font-bold text-foreground">{uniqueIdTypes}</span>
                      </div>
                      
                      <div className="pt-1 space-y-1.5">
                        <span className="text-[9px] uppercase tracking-widest text-muted-foreground">Breakdown by Type</span>
                        {Object.entries(identifierTypes)
                          .sort(([,a], [,b]) => b - a)
                          .map(([type, count]) => (
                          <div key={type} className="flex justify-between items-center text-xs p-1 rounded-sm bg-surface-2 border border-border/40">
                            <span className="capitalize text-muted-foreground">{type}</span>
                            <span className="font-bold text-foreground">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              </div>
            </div>

            {/* Linked Services */}
            {identifiers.some(i => i.profileUrl) && (
              <div className="mt-4">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/60">
                  <Link2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">Linked Services</h3>
                </div>
                <div className="flex flex-wrap gap-3">
                  {identifiers
                    .filter(i => i.profileUrl)
                    .map(i => (
                      <ReconstructedProfileCard
                        key={i.id}
                        url={i.profileUrl!}
                        value={i.value}
                        type={i.type}
                        confidence={i.confidence}
                        platformDisplayName={i.platformDisplayName}
                        profileUrl={i.profileUrl}
                        platform={i.platform}
                        id={`identity-profile-${i.id}`}
                        className="w-full sm:w-[260px]"
                      />
                    ))}
                </div>
              </div>
            )}
          </>
        )}
      </AsyncBoundary>
    </AppShell>
  );
}

