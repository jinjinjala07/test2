import { getDashboard, REVALIDATE_SECONDS, SHEET_URL } from "@/lib/data";
import { compact, fmt } from "@/lib/format";
import BarList from "@/components/BarList";
import CountryTable from "@/components/CountryTable";

const short = (r: string) => r.replace("Eastern Mediterranean", "E. Mediterranean");

export const revalidate = 300; // keep in sync with REVALIDATE_SECONDS

function Section({ id, eyebrow, title, children }: { id?: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mx-auto w-full max-w-[1200px] px-5 py-14 sm:px-8 md:py-20">
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-ink-3">{eyebrow}</p>
      <h2 className="display mb-8 text-4xl leading-[1.05] sm:text-5xl md:mb-10 md:text-[56px]">{title}</h2>
      {children}
    </section>
  );
}

export default async function Page() {
  const { countries, totals, regions, fetchedAt } = await getDashboard();

  const share = (n: number) => (totals.confirmed ? (n / totals.confirmed) * 100 : 0);
  const cfr = share(totals.deaths);
  const weekGrowth = totals.confirmedLastWeek ? ((totals.confirmed - totals.confirmedLastWeek) / totals.confirmedLastWeek) * 100 : 0;

  const top10 = countries.slice(0, 10);
  const marquee = countries.slice(0, 14);
  const surging = countries
    .filter((c) => c.confirmedLastWeek >= 1000 && c.weekPct !== null)
    .sort((a, b) => (b.weekPct ?? 0) - (a.weekPct ?? 0))
    .slice(0, 5);
  const topShare = share(top10.reduce((s, c) => s + c.confirmed, 0));

  const updated = new Date(fetchedAt).toLocaleString("en-US", {
    timeZone: "Asia/Seoul",
    dateStyle: "medium",
    timeStyle: "short",
  });

  const comp = [
    { key: "Recovered", value: totals.recovered, color: "var(--color-s-recovered)" },
    { key: "Active", value: totals.active, color: "var(--color-s-active)" },
    { key: "Deaths", value: totals.deaths, color: "var(--color-s-deaths)" },
  ];

  return (
    <main className="overflow-x-clip">
      {/* NAV */}
      <header className="relative z-20 bg-canvas/70 backdrop-blur">
        <nav className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-4 sm:px-8">
          <a href="#" className="display flex items-center gap-2 text-lg">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-blurple text-sm">✦</span>
            Covid Pulse
          </a>
          <div className="hidden items-center gap-8 text-[16px] font-medium md:flex">
            <a href="#hotspots" className="hover:underline">Hotspots</a>
            <a href="#surging" className="hover:underline">Surging</a>
            <a href="#countries" className="hover:underline">Countries</a>
          </div>
          <a
            href={SHEET_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-[var(--radius-lg)] bg-ink px-4 py-2 text-sm font-medium text-black hover:bg-ink-2"
          >
            Source sheet
          </a>
        </nav>
      </header>

      {/* HERO */}
      <section className="relative -mt-[68px] pt-[68px]">
        <div className="mesh" aria-hidden />
        <div className="relative z-10 mx-auto max-w-[1200px] px-5 pb-16 pt-14 sm:px-8 md:pb-24 md:pt-20">
          <div className="mb-6 inline-flex items-center gap-2 rounded-[var(--radius-pill)] bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-green" />
            Live from Google Sheets · {countries.length} countries · refreshed every{" "}
            {REVALIDATE_SECONDS / 60} min
          </div>
          <h1 className="display max-w-[14ch] text-[44px] leading-[1] sm:text-[64px] md:text-[82px]">
            The world&apos;s Covid pulse
          </h1>
          <p className="mt-5 max-w-xl text-lg font-medium text-ink-2 md:text-xl">
            Every confirmed case, death and recovery across {countries.length} countries — in one loud, live board.
          </p>

          {/* KPI grid: the main data */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:mt-14 md:grid-cols-4">
            <div className="rounded-[var(--radius-xl)] col-span-2 bg-blurple p-7 md:row-span-2 md:p-9">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/80">Total confirmed</p>
              <p className="display tnum mt-3 text-[52px] leading-none sm:text-[72px] md:text-[88px]">{fmt(totals.confirmed)}</p>
              <div className="mt-6 flex flex-wrap gap-2 text-sm font-medium">
                <span className="tnum rounded-[var(--radius-pill)] bg-black/25 px-3 py-1.5">+{fmt(totals.newCases)} new</span>
                <span className="tnum rounded-[var(--radius-pill)] bg-black/25 px-3 py-1.5">+{weekGrowth.toFixed(1)}% vs last week</span>
              </div>

              {/* composition of confirmed */}
              <div className="mt-8">
                <div className="flex h-4 w-full gap-[2px] overflow-hidden rounded-[4px] bg-blurple" role="img"
                  aria-label={comp.map((c) => `${c.key} ${share(c.value).toFixed(1)}%`).join(", ")}>
                  {comp.map((c) => (
                    <div key={c.key} title={`${c.key}: ${fmt(c.value)} (${share(c.value).toFixed(1)}%)`}
                      style={{ width: `${share(c.value)}%`, background: c.key === "Active" ? "#ffffff" : c.color }} />
                  ))}
                </div>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  {comp.map((c) => (
                    <li key={c.key} className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c.key === "Active" ? "#ffffff" : c.color }} />
                      <span className="text-white/85">{c.key}</span>
                      <span className="tnum font-semibold">{share(c.value).toFixed(1)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {[
              { label: "Deaths", value: totals.deaths, delta: totals.newDeaths, note: `${cfr.toFixed(2)}% fatality`, dot: "var(--color-s-deaths)" },
              { label: "Recovered", value: totals.recovered, delta: totals.newRecovered, note: `${share(totals.recovered).toFixed(1)}% of cases`, dot: "var(--color-s-recovered)" },
              { label: "Active", value: totals.active, delta: null, note: `${share(totals.active).toFixed(1)}% of cases`, dot: "#ffffff" },
              { label: "New cases", value: totals.newCases, delta: null, note: "Latest daily report", dot: "var(--color-ink-3)" },
            ].map((k) => (
              <div key={k.label} className="rounded-[28px] bg-indigo/90 p-5 backdrop-blur sm:rounded-[var(--radius-xl)] sm:p-6 md:p-7">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink-2 sm:text-sm">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: k.dot }} />
                  {k.label}
                </p>
                <p className="display tnum mt-3 text-[24px] leading-none sm:text-[36px] lg:text-[42px]">{fmt(k.value)}</p>
                <p className="tnum mt-3 text-xs text-ink-2 sm:text-sm">
                  {k.delta !== null && <span className="mr-2 font-semibold text-ink">+{fmt(k.delta)}</span>}
                  {k.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden bg-blurple py-5" aria-label="Top countries by confirmed cases">
        <div className="marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center" aria-hidden={dup === 1}>
              {marquee.map((c) => (
                <span key={c.name} className="display flex items-center gap-4 whitespace-nowrap px-6 text-3xl md:text-[44px]">
                  {c.name}
                  <span className="tnum text-white/60">{compact(c.confirmed)}</span>
                  <span className="pl-6 text-white/40">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* HOTSPOTS */}
      <Section id="hotspots" eyebrow="Where it hits hardest" title="Top 10 countries">
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="rounded-[var(--radius-xl)] bg-indigo p-6 sm:p-8 lg:col-span-3">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
              <h3 className="text-[22px] font-bold">Confirmed cases</h3>
              <p className="text-sm text-ink-2">
                These 10 hold <span className="tnum font-semibold text-ink">{topShare.toFixed(0)}%</span> of all cases
              </p>
            </div>
            <BarList
              color="var(--color-blurple)"
              items={top10.map((c) => ({ label: c.name, value: c.confirmed, sub: `${fmt(c.deaths)} deaths` }))}
            />
          </div>

          <div className="rounded-[var(--radius-xl)] bg-gradient-to-br from-magenta via-[#b23bd4] to-blurple p-6 sm:p-8 lg:col-span-2">
            <div className="mb-6">
              <h3 className="text-[22px] font-bold">By WHO region</h3>
              <p className="mt-1 text-sm text-white/80">Confirmed cases per region</p>
            </div>
            <BarList
              color="#ffffff"
              track="rgba(0,0,0,0.18)"
              labelWidth="w-32 sm:w-40"
              insideClass="text-black"
              items={regions.map((r) => ({ label: short(r.region), value: r.confirmed, sub: `${r.countries} countries` }))}
            />
            <p className="mt-8 text-sm text-white/85">
              <span className="display tnum text-3xl text-white">{share(regions[0]?.confirmed ?? 0).toFixed(0)}%</span>
              <span className="ml-2">of global cases are in {regions[0]?.region}.</span>
            </p>
          </div>
        </div>
      </Section>

      {/* SURGING */}
      <Section id="surging" eyebrow="1-week growth · countries with 1,000+ cases" title="Fastest growing">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {surging.map((c, i) => (
            <div key={c.name} className={`flex flex-col rounded-[var(--radius-lg)] p-5 ${i === 0 ? "bg-magenta" : "bg-indigo"}`}>
              <div className="flex items-center justify-between">
                <span className="display text-4xl text-white/90">#{i + 1}</span>
                <span className="rounded-[var(--radius-lg)] bg-black/25 px-2.5 py-1 text-xs font-medium whitespace-nowrap">{short(c.region)}</span>
              </div>
              <p className="mt-6 text-[22px] font-bold leading-tight">{c.name}</p>
              <p className="display tnum mt-2 text-[40px] leading-none">+{c.weekPct?.toFixed(1)}%</p>
              <p className="tnum mt-auto pt-4 text-sm text-white/75">
                {fmt(c.confirmedLastWeek)} → {fmt(c.confirmed)}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* TABLE */}
      <Section id="countries" eyebrow="Every country, sortable" title="Country leaderboard">
        <CountryTable countries={countries} regions={regions.map((r) => r.region)} />
      </Section>

      {/* CTA */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[var(--radius-xl)] bg-blurple p-8 md:flex-row md:items-center md:p-12">
          <div>
            <h2 className="display text-4xl leading-[1.05] md:text-[56px]">Edit the sheet.<br />Watch it move.</h2>
            <p className="mt-4 max-w-md text-white/85">
              This board reads the Google Sheet directly. Change a number there and it shows up here within {REVALIDATE_SECONDS / 60} minutes.
            </p>
          </div>
          <a
            href={SHEET_URL}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-[var(--radius-sm)] bg-green px-6 py-3.5 text-lg font-medium text-black hover:brightness-95"
          >
            Open the source sheet
          </a>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-canvas">
        <div className="mx-auto max-w-[1200px] px-5 pt-10 sm:px-8">
          <div className="flex flex-col gap-2 border-t border-hair pt-8 text-sm text-ink-2 md:flex-row md:justify-between">
            <p>
              Data: <span className="text-ink">country_wise_latest</span> (Google Sheets, live)
            </p>
            <p className="tnum">Page built {updated} KST</p>
          </div>
          <p className="display select-none pb-4 pt-10 text-center text-[17vw] leading-[0.8] text-indigo md:text-[180px]" aria-hidden>
            Covid Pulse
          </p>
        </div>
      </footer>
    </main>
  );
}
