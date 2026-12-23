export function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Undated";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Normalize confidence values from either a 0..1 float or a 0..100 percentage
 * into a canonical 0..1 float clamped to [0, 1].
 */
export function normalizeConfidence(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const normalized = value > 1 ? value / 100 : value;
  return Math.max(0, Math.min(1, normalized));
}

/**
 * Format a confidence score (0..1 float or 0..100 percentage) as a whole-number
 * percentage string such as "85%".
 */
export function formatConfidencePct(value: number): string {
  return `${Math.round(normalizeConfidence(value) * 100)}%`;
}
