import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { StatusBadge, SeverityBadge } from "@/components/badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, ArrowUpDown, ArrowUpRight, Trash2 } from "lucide-react";
import { AsyncBoundary, EmptyState } from "@/components/states";
import { useInvestigations, useDeleteInvestigation } from "@/hooks/use-osint-data";
import { fmtDate } from "@/lib/format";
import { isAuthenticated } from "@/lib/auth";
import { redirectToAuthModal } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";
import { ConfirmationModal } from "@/components/ui/confirmation-modal";
import type { Investigation, InvestigationStatus, Severity } from "@/types/domain";

export const Route = createFileRoute("/investigations/")({
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) redirectToAuthModal(location);
  },
  head: () => ({ meta: [{ title: "Investigations — IntelWeave" }] }),
  component: List,
});

type StatusFilter = "all" | InvestigationStatus;
type SortKey = "recent" | "name" | "severity";

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
];

function formatShortId(id: string): string {
  if (/^INV-\d+$/i.test(id)) return id.toUpperCase();
  return id.replace(/-/g, "").slice(0, 6).toUpperCase();
}

function applyFilters(
  data: Investigation[],
  query: string,
  status: StatusFilter,
  sort: SortKey,
): Investigation[] {
  const q = query.trim().toLowerCase();
  let list = data.filter(
    (i) =>
      (status === "all" || i.status === status) &&
      (q === "" ||
        i.name.toLowerCase().includes(q) ||
        i.target.toLowerCase().includes(q) ||
        i.id.toLowerCase().includes(q)),
  );
  if (sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "severity")
    list = [...list].sort(
      (a, b) => SEVERITY_WEIGHT[a.severity] - SEVERITY_WEIGHT[b.severity],
    );
  if (sort === "recent")
    list = [...list].sort(
      (a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt),
    );
  return list;
}

function List() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [deleteTarget, setDeleteTarget] = useState<Investigation | null>(null);
  const resource = useInvestigations();
  const deleteInv = useDeleteInvestigation();
  const all = resource.data ?? [];
  const filtered = useMemo(
    () => applyFilters(all, query, status, sort),
    [all, query, status, sort],
  );

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: all.length,
      active: 0,
      pending: 0,
      completed: 0,
      failed: 0,
    };
    for (const inv of all) counts[inv.status] += 1;
    return counts;
  }, [all]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteInv.mutate(deleteTarget.id);
      resource.refetch?.();
    } catch {
      /* error surfaced via deleteInv.error */
    } finally {
      setDeleteTarget(null);
    }
  }, [deleteTarget, deleteInv, resource]);

  const hasActiveFilters = query.trim() !== "" || status !== "all";

  return (
    <AppShell
      title="Investigations"
      subtitle={`${filtered.length} of ${all.length} registered ${all.length === 1 ? "case" : "cases"}`}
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
      <ConfirmationModal
        open={!!deleteTarget}
        title="Delete investigation?"
        description={
          <>
            <strong className="text-foreground">{deleteTarget?.name}</strong> will be permanently deleted
            along with all its connector results, identifiers, and facts. This action cannot be undone.
          </>
        }
        confirmLabel="Delete"
        destructive
        isPending={deleteInv.isPending}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Open-canvas status filter rail + search/sort bar */}
      <div className="pb-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter by investigation status"
          className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0"
        >
          {STATUS_TABS.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatus(tab.value)}
                className={cn(
                  "px-3 py-1.5 text-xs font-mono whitespace-nowrap rounded-[2px] transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
                  active
                    ? "bg-primary/12 text-primary font-semibold border border-primary/30"
                    : "text-muted-foreground hover:text-foreground hover:bg-surface border border-transparent",
                )}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-70">{statusCounts[tab.value]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none sm:w-64 min-w-[200px]">
            <Search
              className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <label className="sr-only" htmlFor="inv-search">
              Filter investigations
            </label>
            <Input
              id="inv-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter name, target, or ID…"
              className="h-8 pl-8 text-xs bg-surface border-border font-mono rounded-[2px]"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger
              className="w-[164px] h-8 text-xs bg-surface border-border font-mono rounded-[2px]"
              aria-label="Sort order"
            >
              <ArrowUpDown className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" aria-hidden="true" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recently updated</SelectItem>
              <SelectItem value="name">Name A–Z</SelectItem>
              <SelectItem value="severity">Severity</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Borderless hairline-divided registry table */}
      <AsyncBoundary resource={resource}>
        {() => (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[11px] uppercase font-mono tracking-wider text-muted-foreground border-b border-border">
                  <th scope="col" className="py-3 pr-4 font-medium w-24">ID</th>
                  <th scope="col" className="py-3 px-3 font-medium">Investigation</th>
                  <th scope="col" className="py-3 px-3 font-medium">Seed Target</th>
                  <th scope="col" className="py-3 px-3 font-medium hidden md:table-cell">Severity</th>
                  <th scope="col" className="py-3 px-3 font-medium">Status</th>
                  <th scope="col" className="py-3 px-3 font-medium hidden lg:table-cell w-40">Progress</th>
                  <th scope="col" className="py-3 px-3 font-medium hidden sm:table-cell">Updated</th>
                  <th scope="col" className="py-3 pl-3 font-medium text-right sr-only">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((inv) => {
                  const shortId = formatShortId(inv.id);
                  return (
                    <tr
                      key={inv.id}
                      className="group hover:bg-surface transition-colors"
                    >
                      <td
                        className="py-3.5 pr-4 font-mono text-[11px] tabular-nums text-muted-foreground whitespace-nowrap"
                        title={`Investigation ID: ${inv.id}`}
                      >
                        {shortId}
                      </td>
                      <td className="py-3.5 px-3 min-w-[200px]">
                        <Link
                          to="/investigations/$id"
                          params={{ id: inv.id }}
                          className="inline-flex items-center gap-1.5 font-display text-sm font-medium text-foreground group-hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
                        >
                          <span>{inv.name}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-muted-foreground max-w-[220px] truncate">
                        {inv.target || "—"}
                      </td>
                      <td className="py-3.5 px-3 hidden md:table-cell">
                        {inv.hasSeverity !== false ? (
                          <SeverityBadge severity={inv.severity} />
                        ) : (
                          <span className="font-mono text-[11px] text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="py-3.5 px-3 hidden lg:table-cell">
                        <div className="flex items-center gap-2">
                          <div
                            className="h-[2px] flex-1 bg-[var(--track)] overflow-hidden"
                            role="progressbar"
                            aria-label={`${inv.name} progress`}
                            aria-valuenow={inv.progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          >
                            <div
                              className={cn(
                                "h-full",
                                inv.status === "failed"
                                  ? "bg-destructive"
                                  : inv.status === "completed"
                                    ? "bg-success"
                                    : "bg-primary",
                              )}
                              style={{ width: `${inv.progress}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground w-9 text-right">
                            {inv.progress}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] tabular-nums text-muted-foreground whitespace-nowrap hidden sm:table-cell">
                        {fmtDate(inv.updatedAt)}
                      </td>
                      <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${inv.name}`}
                          className="h-7 w-7 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-[2px]"
                          onClick={() => setDeleteTarget(inv)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-16">
                      <EmptyState
                        title={
                          hasActiveFilters
                            ? "No investigations match your filters"
                            : "No investigations recorded yet"
                        }
                        description={
                          hasActiveFilters
                            ? "Clear your search or status filter to view all investigations."
                            : "Create your first investigation to run modular OSINT connectors."
                        }
                        action={
                          hasActiveFilters ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs font-mono rounded-[2px]"
                              onClick={() => {
                                setQuery("");
                                setStatus("all");
                              }}
                            >
                              Clear filters
                            </Button>
                          ) : (
                            <Button
                              asChild
                              size="sm"
                              className="bg-primary text-primary-foreground text-xs rounded-[2px]"
                            >
                              <Link to="/investigations/new">
                                <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" /> Start Investigation
                              </Link>
                            </Button>
                          )
                        }
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {filtered.length > 0 && (
              <div className="pt-4 mt-2 border-t border-border flex items-center justify-between text-[11px] font-mono text-muted-foreground tabular-nums">
                <span>
                  Showing {filtered.length} of {all.length}{" "}
                  {all.length === 1 ? "investigation" : "investigations"}
                </span>
                <span>Sorted by {sort === "recent" ? "latest update" : sort}</span>
              </div>
            )}
          </div>
        )}
      </AsyncBoundary>
    </AppShell>
  );
}
