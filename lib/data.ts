import Papa from "papaparse";

export const SHEET_ID = "17cM2H8fDIOO4jT5W3-p-k1StFlrwY8pdn8wjgYgSuhI";
export const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit?usp=sharing`;
const CSV_URL =
  process.env.SHEET_CSV_URL ??
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

export const REVALIDATE_SECONDS = 300;

export type Country = {
  name: string;
  region: string;
  confirmed: number;
  deaths: number;
  recovered: number;
  active: number;
  newCases: number;
  newDeaths: number;
  newRecovered: number;
  deathRate: number | null; // deaths per 100 cases
  recoveryRate: number | null; // recovered per 100 cases
  confirmedLastWeek: number;
  weekChange: number;
  weekPct: number | null;
};

export type Totals = {
  confirmed: number;
  deaths: number;
  recovered: number;
  active: number;
  newCases: number;
  newDeaths: number;
  newRecovered: number;
  confirmedLastWeek: number;
};

export type RegionStat = { region: string; confirmed: number; deaths: number; countries: number };

export type Dashboard = {
  countries: Country[];
  totals: Totals;
  regions: RegionStat[];
  fetchedAt: string;
};

function num(v: unknown): number {
  if (v === undefined || v === null) return 0;
  const n = Number(String(v).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

function ratio(v: unknown): number | null {
  if (v === undefined || v === null || String(v).trim() === "") return null;
  const n = Number(String(v).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : null; // "inf" -> null
}

function parse(csv: string): Country[] {
  const { data } = Papa.parse<Record<string, string>>(csv.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  return data
    .filter((r) => r["Country/Region"] && r["Country/Region"].trim() !== "")
    .map((r) => {
      const confirmed = num(r["Confirmed"]);
      const deaths = num(r["Deaths"]);
      const recovered = num(r["Recovered"]);
      return {
        name: r["Country/Region"].trim().replace(/\*$/, ""),
        region: (r["WHO Region"] || "Unknown").trim(),
        confirmed,
        deaths,
        recovered,
        active: num(r["Active"]),
        newCases: num(r["New cases"]),
        newDeaths: num(r["New deaths"]),
        newRecovered: num(r["New recovered"]),
        deathRate: confirmed > 0 ? ratio(r["Deaths / 100 Cases"]) : null,
        recoveryRate: confirmed > 0 ? ratio(r["Recovered / 100 Cases"]) : null,
        confirmedLastWeek: num(r["Confirmed last week"]),
        weekChange: num(r["1 week change"]),
        weekPct: ratio(r["1 week % increase"]),
      };
    });
}

// Throws on failure: at build time the deploy fails loudly; at runtime Next keeps serving the last good page.
async function loadCsv(): Promise<string> {
  const res = await fetch(CSV_URL, { next: { revalidate: REVALIDATE_SECONDS }, redirect: "follow" });
  if (!res.ok) throw new Error(`Sheet fetch failed: HTTP ${res.status}`);
  const csv = await res.text();
  if (!csv.includes("Country/Region")) throw new Error("Sheet did not return the expected CSV");
  return csv;
}

export async function getDashboard(): Promise<Dashboard> {
  const csv = await loadCsv();
  const countries = parse(csv).sort((a, b) => b.confirmed - a.confirmed);

  const totals = countries.reduce<Totals>(
    (t, c) => ({
      confirmed: t.confirmed + c.confirmed,
      deaths: t.deaths + c.deaths,
      recovered: t.recovered + c.recovered,
      active: t.active + c.active,
      newCases: t.newCases + c.newCases,
      newDeaths: t.newDeaths + c.newDeaths,
      newRecovered: t.newRecovered + c.newRecovered,
      confirmedLastWeek: t.confirmedLastWeek + c.confirmedLastWeek,
    }),
    { confirmed: 0, deaths: 0, recovered: 0, active: 0, newCases: 0, newDeaths: 0, newRecovered: 0, confirmedLastWeek: 0 }
  );

  const map = new Map<string, RegionStat>();
  for (const c of countries) {
    const r = map.get(c.region) ?? { region: c.region, confirmed: 0, deaths: 0, countries: 0 };
    r.confirmed += c.confirmed;
    r.deaths += c.deaths;
    r.countries += 1;
    map.set(c.region, r);
  }
  const regions = [...map.values()].sort((a, b) => b.confirmed - a.confirmed);

  return { countries, totals, regions, fetchedAt: new Date().toISOString() };
}
