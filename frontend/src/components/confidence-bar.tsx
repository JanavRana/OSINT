import { cn } from "@/lib/utils";

interface ConfidenceBarProps {
  value: number;
  className?: string;
  showValue?: boolean;
  showQualifier?: boolean;
  valueWidthClass?: string;
  ariaLabel?: string;
}

export function formatConfidencePercent(value: number): number {
  const pct = value <= 1 ? value * 100 : value;
  return Math.round(pct);
}

function barColorFor(value: number): string {
  if (value >= 70) return "var(--success)";
  if (value >= 50) return "var(--warning)";
  return "var(--destructive)";
}

function labelColorFor(value: number): string {
  if (value >= 70) return "text-success";
  if (value >= 50) return "text-warning";
  return "text-destructive";
}

export function ConfidenceBar({
  value,
  className,
  showValue = true,
  showQualifier = false,
  valueWidthClass = "w-9",
  ariaLabel = "Confidence",
}: ConfidenceBarProps) {
  const percentValue = formatConfidencePercent(value);
  const clamped = Math.max(0, Math.min(100, percentValue));
  const verified = clamped >= 70;

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className="relative h-2 flex-1 rounded-[1px] overflow-visible"
        style={{ background: "var(--track)" }}
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-[1px] transition-all duration-300 ease-out"
          style={{
            width: `${clamped}%`,
            background: barColorFor(clamped),
          }}
        />
        {/* Deterministic 70% verified/inferred threshold tick */}
        <span
          aria-hidden="true"
          title="70% verified observation threshold"
          className="absolute -top-0.5 -bottom-0.5 w-px bg-foreground/45 pointer-events-none"
          style={{ left: "70%" }}
        />
      </div>
      {showValue && (
        <span
          className={cn(
            "text-xs font-mono font-semibold tabular-nums text-right shrink-0",
            valueWidthClass,
            labelColorFor(clamped),
          )}
        >
          {clamped}%
        </span>
      )}
      {showQualifier && (
        <span
          className={cn(
            "text-[11px] font-mono uppercase tracking-wider shrink-0",
            verified ? "text-success" : "text-warning",
          )}
        >
          {verified ? "Verified" : "Inferred"}
        </span>
      )}
    </div>
  );
}
