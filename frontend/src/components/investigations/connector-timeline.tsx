import { CheckCircle2, XCircle, Loader2, Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { ExecutionConnectorResult } from "@/types/domain";

const statusConfig = {
  success: {
    icon: CheckCircle2,
    color: "text-success",
    node: "border-success/50 bg-success/10 text-success",
    label: "SUCCESS",
  },
  succeeded: {
    icon: CheckCircle2,
    color: "text-success",
    node: "border-success/50 bg-success/10 text-success",
    label: "SUCCESS",
  },
  failed: {
    icon: XCircle,
    color: "text-destructive",
    node: "border-destructive/50 bg-destructive/10 text-destructive",
    label: "FAILED · ISOLATED",
  },
  running: {
    icon: Loader2,
    color: "text-primary",
    node: "border-primary/50 bg-primary/10 text-primary",
    label: "RUNNING",
  },
  queued: {
    icon: Clock3,
    color: "text-muted-foreground",
    node: "border-border bg-surface text-muted-foreground",
    label: "QUEUED",
  },
} as const;

function getStatusConfig(status: string) {
  return statusConfig[status as keyof typeof statusConfig] ?? statusConfig.queued;
}

function durationLabel(startedAt: string | null, finishedAt: string | null): string {
  if (!startedAt || !finishedAt) return "—";
  const diff = new Date(finishedAt).getTime() - new Date(startedAt).getTime();
  if (Number.isNaN(diff) || diff < 0) return "—";
  if (diff < 1000) return `${diff}ms`;
  return `${(diff / 1000).toFixed(1)}s`;
}

interface ConnectorTimelineProps {
  results: ExecutionConnectorResult[];
  className?: string;
}

export function ConnectorTimeline({ results, className }: ConnectorTimelineProps) {
  if (results.length === 0) {
    return (
      <p className="text-xs font-mono text-muted-foreground py-4">
        No connector results recorded.
      </p>
    );
  }

  return (
    <div className={cn("relative font-mono text-xs", className)}>
      <div
        className="absolute left-[13px] top-3 bottom-3 w-px bg-border"
        aria-hidden="true"
      />
      <ol className="divide-y divide-border/60" aria-label="Connector execution timeline">
        {results.map((cr, idx) => {
          const cfg = getStatusConfig(cr.status);
          const Icon = cfg.icon;
          return (
            <li
              key={`${cr.connectorName}-${cr.startedAt ?? idx}`}
              className="relative flex items-start gap-4 py-3.5 first:pt-1"
            >
              <div
                className={cn(
                  "relative z-10 h-7 w-7 shrink-0 rounded-[2px] grid place-items-center border bg-background",
                  cfg.node,
                )}
                aria-hidden="true"
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5",
                    cr.status === "running" && "animate-spin",
                  )}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                  <span className="font-display font-medium text-sm text-foreground">
                    {cr.connectorName}
                  </span>
                  <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
                    <span className={cn("font-semibold uppercase tracking-wider", cfg.color)}>
                      {cfg.label}
                    </span>
                    <span className="text-muted-foreground">
                      {durationLabel(cr.startedAt, cr.finishedAt)}
                    </span>
                  </div>
                </div>

                {(cr.startedAt || cr.finishedAt) && (
                  <div className="mt-1 flex flex-wrap gap-4 text-[11px] text-muted-foreground tabular-nums">
                    {cr.startedAt && <span>Started {fmtDate(cr.startedAt)}</span>}
                    {cr.finishedAt && <span>Finished {fmtDate(cr.finishedAt)}</span>}
                  </div>
                )}

                {cr.errorMessage && (
                  <p className="mt-2 text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded-[2px] px-2.5 py-1.5 break-words">
                    {cr.errorMessage}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
