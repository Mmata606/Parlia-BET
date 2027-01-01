import type { Metadata } from 'next'
import Link from 'next/link'
import { PerformanceMetricsCarousel } from '@/components/immersive/page-carousels'
import { PublicPerformanceChart } from '@/components/performance/public-performance-chart'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { formatUpdatedAt, pct } from '@/lib/format'
import { getLedger } from '@/lib/ledger'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Performance — every pick, on the record',
  description:
    'Live Parliabet ledger record: settled hit rate, units, ROI and Banker vs Plus 1 splits at a flat one-unit stake.',
}

function signed(value: number, digits = 2): string {
  if (Math.abs(value) < 0.0005) return (0).toFixed(digits)
  return `${value > 0 ? '+' : '−'}${Math.abs(value).toFixed(digits)}`
}

export default async function PerformancePage() {
  const ledger = await getLedger()
  const { summary } = ledger
  const gradedCount = summary.all.count

  const kpis = [
    {
      label: 'Settled hit rate',
      value: gradedCount ? pct(summary.all.hitRate) : '—',
      sub: gradedCount ? `${summary.all.won} won · ${summary.all.lost} lost` : 'none graded yet',
    },
    {
      label: 'Net units',
      value: gradedCount ? `${signed(summary.all.units)} u` : '—',
      sub: 'flat 1.00 u stake',
    },
    {
      label: 'Return (ROI)',
      value: gradedCount ? `${signed(summary.all.roi * 100, 1)}%` : '—',
      sub: gradedCount ? `expected ${pct(summary.all.expected)} hit rate` : 'waiting on results',
    },
    {
      label: 'Open picks',
      value: String(ledger.open.length),
      sub: `Updated ${formatUpdatedAt(ledger.generatedAt)} SAST`,
    },
  ]

  const chartData = gradedCount
    ? [
        {
          label: 'All picks',
          hitRate: Number((summary.all.hitRate * 100).toFixed(1)),
          expected: Number((summary.all.expected * 100).toFixed(1)),
        },
        {
          label: 'Banker',
          hitRate: Number((summary.banker.hitRate * 100).toFixed(1)),
          expected: Number((summary.banker.expected * 100).toFixed(1)),
        },
        {
          label: 'Plus 1',
          hitRate: Number((summary.plus1.hitRate * 100).toFixed(1)),
          expected: Number((summary.plus1.expected * 100).toFixed(1)),
        },
      ]
    : []

  const leagueBuckets = new Map<
    string,
    { name: string; won: number; lost: number; units: number }
  >()
  for (const bet of ledger.settled) {
    const existing = leagueBuckets.get(bet.leagueShortName) ?? {
      name: bet.leagueShortName,
      won: 0,
      lost: 0,
      units: 0,
    }
    if (bet.won) existing.won += 1
    else existing.lost += 1
    existing.units += bet.profit ?? 0
    leagueBuckets.set(bet.leagueShortName, existing)
  }
  const leagueRows = [...leagueBuckets.values()].sort(
    (a, b) => b.won + b.lost - (a.won + a.lost),
  )

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-10 sm:px-6 lg:px-8 lg:pt-5">
          <div className="glass-lime-halo rounded-[28px] p-6 text-paper sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                Performance
              </p>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/60">
                Updated {formatUpdatedAt(ledger.generatedAt)} SAST
              </span>
            </div>
            <h1 className="mt-5 max-w-3xl text-balance font-display text-[clamp(2.3rem,5vw,4.2rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
              Every pick, on the record.
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-paper/75 sm:text-base">
              Every Banker and Plus 1 on the card is tracked at a flat one-unit
              stake against our fair zero-margin odds. Wins, losses and returns
              sit right here in the open.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {kpis.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-paper/12 bg-paper/[0.06] px-4 py-3.5"
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/55">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-display text-[26px] font-extrabold leading-none tracking-[-0.05em] text-paper sm:text-[28px]">
                    {stat.value}
                  </p>
                  <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.06em] text-paper/55">
                    {stat.sub}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/my-bets"
                prefetch={false}
                className="inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-xs font-bold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper"
              >
                Open My Bets ledger
              </Link>
              <Link
                href="/card"
                prefetch={false}
                className="inline-flex items-center gap-2 rounded-full border border-paper/20 px-4 py-2 text-xs font-bold text-paper transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
              >
                Open The Card
              </Link>
            </div>
          </div>

          <div className="mt-5">
            <PerformanceMetricsCarousel
              metrics={kpis.map((k, idx) => ({
                id: `kpi-${idx}`,
                label: k.label,
                value: k.value,
                sub: k.sub,
              }))}
            />
          </div>

          <section className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Banker split
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-[-0.04em] text-ink">
                {summary.banker.count ? pct(summary.banker.hitRate) : '—'}
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {summary.banker.won}–{summary.banker.lost} · {signed(summary.banker.units)} u · ROI{' '}
                {summary.banker.count ? `${signed(summary.banker.roi * 100, 1)}%` : '—'}
              </p>
            </div>
            <div className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Plus 1 split
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-[-0.04em] text-ink">
                {summary.plus1.count ? pct(summary.plus1.hitRate) : '—'}
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {summary.plus1.won}–{summary.plus1.lost} · {signed(summary.plus1.units)} u · ROI{' '}
                {summary.plus1.count ? `${signed(summary.plus1.roi * 100, 1)}%` : '—'}
              </p>
            </div>
            <div className="rounded-3xl border border-ink/10 bg-lime p-5 text-ink paper-shadow">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/65">
                Ledger rules
              </p>
              <p className="mt-2 text-xs leading-relaxed text-ink/80">
                Flat 1.00 u stake at zero-margin fair odds (1 ÷ probability).
                Wins return the fair odds; losses cost the unit. Probabilities
                are never guarantees — 18+ play responsibly.
              </p>
            </div>
          </section>

          <div className="mt-5 grid grid-cols-1 gap-5 pb-8 lg:grid-cols-12">
            <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:col-span-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Actual vs expected
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
                Hit rate snapshot
              </h2>
              <div className="mt-4">
                <PublicPerformanceChart data={chartData} />
              </div>
            </section>

            <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                By competition
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
                Settled breakdown
              </h2>
              {leagueRows.length > 0 ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[260px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-ink/15 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                        <th className="py-2 pr-2">League</th>
                        <th className="px-2 py-2 text-center">W–L</th>
                        <th className="py-2 pl-2 text-right">Units</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/10">
                      {leagueRows.map((row) => (
                        <tr key={row.name}>
                          <td className="py-2.5 pr-2 font-semibold text-ink">{row.name}</td>
                          <td className="px-2 py-2.5 text-center font-mono text-ink/80">
                            {row.won}–{row.lost}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono font-medium text-ink">
                            {signed(row.units)} u
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  No settled picks yet in this window.
                </p>
              )}
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
