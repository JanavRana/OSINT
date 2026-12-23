import { cn } from "@/lib/utils";
import type { DashboardStat, StatTone } from "@/types/domain";

const valueTone: Record<StatTone, string> = {
  cyan: "text-foreground",
  violet: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-destructive",
  neutral: "text-foreground",
};

export function StatCard({ stat }: { stat: DashboardStat }) {
  return (
    <div className="px-5 py-4 bg-surface">
      <div className="text-[11px] uppercase font-mono tracking-wider text-muted-foreground">
        {stat.label}
      </div>
      <div
        className={cn(
          "mt-2 text-3xl font-mono font-semibold tabular-nums tracking-tight leading-none",
          valueTone[stat.tone],
        )}
      >
        {stat.value}
      </div>
      <div className="mt-2.5 text-xs text-muted-foreground font-mono truncate">
        {stat.delta}
      </div>
    </div>
  );
}

