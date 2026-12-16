export const fmt = (n: number) => n.toLocaleString("en-US");

export function compact(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, "")}M`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, "")}K`;
  return String(n);
}

export const pct = (n: number | null, d = 1) => (n === null ? "–" : `${n.toFixed(d)}%`);
