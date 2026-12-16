import { compact, fmt } from "@/lib/format";

type Item = { label: string; value: number; sub?: string };

/** Horizontal bar list: one series, value at the tip, hover tooltip, square at baseline / 4px rounded end. */
export default function BarList({
  items,
  color,
  track = "rgba(255,255,255,0.06)",
  labelWidth = "w-28 sm:w-36",
  valueClass = "text-ink",
  insideClass = "text-ink",
}: {
  items: Item[];
  color: string;
  track?: string;
  labelWidth?: string;
  valueClass?: string;
  insideClass?: string;
}) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="flex flex-col gap-[10px]" role="list">
      {items.map((it, idx) => {
        const w = (it.value / max) * 100;
        return (
          <li key={it.label} className="bar-row flex items-center gap-3" tabIndex={0} aria-label={`${it.label}: ${fmt(it.value)}`}>
            <span className={`${labelWidth} shrink-0 truncate text-sm font-medium`}>
              <span className="tnum mr-2 text-xs opacity-60">{String(idx + 1).padStart(2, "0")}</span>
              {it.label}
            </span>
            <div className="relative h-[22px] flex-1 rounded-r-[4px]" style={{ background: track }}>
              <div
                className="bar-fill h-full rounded-r-[4px] transition-[filter]"
                style={{ width: `${Math.max(w, 0.6)}%`, background: color }}
              />
              <span
                className={`tnum absolute top-1/2 -translate-y-1/2 text-sm font-semibold ${w > 78 ? insideClass : valueClass}`}
                style={w > 78 ? { right: 8 } : { left: `calc(${w}% + 8px)` }}
              >
                {compact(it.value)}
              </span>
              <div className="tip absolute -top-11 left-0 z-10 whitespace-nowrap rounded-[10px] bg-[#05071f] px-3 py-2 text-xs shadow-[0_3px_24px_rgba(0,0,0,.5)]">
                <span className="font-semibold">{it.label}</span>
                <span className="tnum ml-2">{fmt(it.value)}</span>
                {it.sub && <span className="ml-2 text-ink-2">{it.sub}</span>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
