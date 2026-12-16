"use client";

import { useMemo, useState } from "react";
import type { Country } from "@/lib/data";
import { fmt, pct } from "@/lib/format";

type SortKey = "confirmed" | "deaths" | "recovered" | "active" | "newCases" | "deathRate" | "weekPct";

const COLS: { key: SortKey; label: string; hideSm?: boolean }[] = [
  { key: "confirmed", label: "Confirmed" },
  { key: "deaths", label: "Deaths" },
  { key: "recovered", label: "Recovered", hideSm: true },
  { key: "active", label: "Active", hideSm: true },
  { key: "newCases", label: "New cases" },
  { key: "deathRate", label: "Fatality", hideSm: true },
  { key: "weekPct", label: "1-wk Δ", hideSm: true },
];

const PAGE = 20;

export default function CountryTable({ countries, regions }: { countries: Country[]; regions: string[] }) {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<string>("All");
  const [sort, setSort] = useState<SortKey>("confirmed");
  const [desc, setDesc] = useState(true);
  const [limit, setLimit] = useState(PAGE);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const f = countries.filter(
      (c) => (region === "All" || c.region === region) && (!needle || c.name.toLowerCase().includes(needle))
    );
    return f.sort((a, b) => {
      const av = a[sort] ?? -Infinity;
      const bv = b[sort] ?? -Infinity;
      return desc ? (bv as number) - (av as number) : (av as number) - (bv as number);
    });
  }, [countries, q, region, sort, desc]);

  const rank = useMemo(() => {
    const m = new Map<string, number>();
    countries.forEach((c, i) => m.set(c.name, i + 1)); // countries arrive sorted by confirmed
    return m;
  }, [countries]);

  const onSort = (k: SortKey) => {
    if (k === sort) setDesc(!desc);
    else {
      setSort(k);
      setDesc(true);
    }
  };

  const shown = rows.slice(0, limit);

  return (
    <div>
      {/* filter row */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {["All", ...regions].map((r) => (
            <button
              key={r}
              onClick={() => {
                setRegion(r);
                setLimit(PAGE);
              }}
              className={`rounded-[var(--radius-pill)] px-4 py-2 text-sm font-medium transition-colors ${
                region === r ? "bg-blurple text-ink" : "bg-indigo text-ink-2 hover:bg-indigo-2 hover:text-ink"
              }`}
              aria-pressed={region === r}
            >
              {r}
            </button>
          ))}
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">Search country</span>
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search a country…"
            className="w-full rounded-[var(--radius-sm)] border border-hair bg-indigo px-4 py-3 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-blurple"
          />
        </label>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-lg)] bg-indigo">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-ink-3">
              <th className="sticky left-0 w-14 bg-indigo px-4 py-4 font-medium">#</th>
              <th className="sticky left-14 bg-indigo px-2 py-4 font-medium">Country</th>
              {COLS.map((c) => (
                <th key={c.key} className={`px-4 py-4 text-right font-medium ${c.hideSm ? "hidden md:table-cell" : ""}`}>
                  <button
                    onClick={() => onSort(c.key)}
                    className={`inline-flex items-center gap-1 uppercase tracking-wider hover:text-ink ${sort === c.key ? "text-ink" : ""}`}
                    aria-sort={sort === c.key ? (desc ? "descending" : "ascending") : "none"}
                  >
                    {c.label}
                    <span className="text-[10px]">{sort === c.key ? (desc ? "▼" : "▲") : "↕"}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.name} className="group">
                <td className="tnum sticky left-0 w-14 border-t border-hair bg-indigo px-4 py-3 text-ink-3 group-hover:bg-indigo-2">
                  {rank.get(c.name)}
                </td>
                <td className="sticky left-14 border-t border-hair bg-indigo px-2 py-3 group-hover:bg-indigo-2">
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-xs text-ink-3">{c.region}</div>
                </td>
                <td className="tnum border-t border-hair px-4 py-3 text-right font-semibold group-hover:bg-indigo-2">{fmt(c.confirmed)}</td>
                <td className="tnum border-t border-hair px-4 py-3 text-right group-hover:bg-indigo-2">{fmt(c.deaths)}</td>
                <td className="tnum hidden border-t border-hair px-4 py-3 text-right group-hover:bg-indigo-2 md:table-cell">
                  {c.recovered === 0 ? <span className="text-ink-3" title="Not reported">–</span> : fmt(c.recovered)}
                </td>
                <td className="tnum hidden border-t border-hair px-4 py-3 text-right group-hover:bg-indigo-2 md:table-cell">{fmt(c.active)}</td>
                <td className="tnum border-t border-hair px-4 py-3 text-right group-hover:bg-indigo-2">
                  {c.newCases > 0 ? `+${fmt(c.newCases)}` : <span className="text-ink-3">0</span>}
                </td>
                <td className="tnum hidden border-t border-hair px-4 py-3 text-right group-hover:bg-indigo-2 md:table-cell">{pct(c.deathRate, 2)}</td>
                <td className="tnum hidden border-t border-hair px-4 py-3 text-right group-hover:bg-indigo-2 md:table-cell">
                  {c.weekPct === null ? "–" : `${c.weekPct > 0 ? "+" : ""}${c.weekPct.toFixed(1)}%`}
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={9} className="border-t border-hair px-4 py-10 text-center text-ink-2">
                  No country matches “{q}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex flex-col items-center gap-3 text-sm text-ink-2 sm:flex-row sm:justify-between">
        <span className="tnum">
          Showing {Math.min(limit, rows.length)} of {rows.length} countries
        </span>
        {limit < rows.length && (
          <button
            onClick={() => setLimit(limit + PAGE * 2)}
            className="rounded-[var(--radius-lg)] bg-ink px-5 py-2.5 font-medium text-black hover:bg-ink-2"
          >
            Show more
          </button>
        )}
      </div>
    </div>
  );
}
