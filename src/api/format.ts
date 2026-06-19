export function clampRemaining(usedPercent: number): number {
  return Math.min(100, Math.max(0, Math.round(usedPercent)));
}

export function formatRelativeReset(reset: Date, now: number = Date.now()): string {
  const diff = reset.getTime() - now;
  if (diff <= 60_000) return "now";

  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
