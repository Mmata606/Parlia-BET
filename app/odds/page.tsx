import type { Metadata } from 'next'
import Link from 'next/link'
import { Scale } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getMatchweek } from '@/lib/feed'
import { formatKickoff, formatShortDate, pct } from '@/lib/format'

export const revalidate = 180

export const metadata: Metadata = {
  title: 'Fair Odds Centre — margin-free model prices',
  description: 'Model-implied fair decimal prices (1 ÷ probability) with zero bookmaker margin across active fixtures.',
}

function fair(p: number): string {
  if (!Number.isFinite(p) || p <= 0.01) return '—'
  return (1 / p).toFixed(2)
}

export default async function OddsCentrePage() {
  const matchweek = await getMatchweek()
  const upcoming = matchweek.fixtures.filter((f) => f.status !== 'post').slice(0, 30)

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            <Scale aria-hidden="true" className="size-3.5" />
            Fair Odds Centre
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            Margin-free model prices
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-paper/65">
            Every price below is ParliaBet&apos;s own model probability inverted (<span className="font-mono text-lime">1 ÷ p</span>) with zero bookmaker overround. These are analytical reference prices — not live sportsbook quotes.
          </p>
        </section>

        <section className="glass-obsidian-card overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-paper/15 font-mono text-[9.5px] uppercase tracking-[0.12em] text-paper/50">
                  <th className="px-4 py-3">Match</th>
                  <th className="px-3 py-3">Kick-off</th>
                  <th className="px-3 py-3 text-right">1 (Fair)</th>
                  <th className="px-3 py-3 text-right">X (Fair)</th>
                  <th className="px-3 py-3 text-right">2 (Fair)</th>
                  <th className="px-3 py-3 text-right">BTTS Yes</th>
                  <th className="px-4 py-3 text-right">Over 2.5</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper/10">
                {upcoming.map((f) => (
                  <tr key={f.id} className="hover:bg-paper/[0.04]">
                    <td className="px-4 py-3">
                      <Link href={`/match/${f.id}`} prefetch={false} className="font-bold text-paper hover:text-lime">
                        {f.home.shortName} v {f.away.shortName}
                      </Link>
                      <p className="text-[10px] text-paper/50">{f.leagueShortName}</p>
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-paper/65 tabular-nums">
                      {formatShortDate(f.dateKey)} {formatKickoff(f.date)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-paper">
                      {fair(f.prediction.homeWin)} <span className="text-[10px] text-paper/45">({pct(f.prediction.homeWin)})</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-paper">
                      {fair(f.prediction.draw)} <span className="text-[10px] text-paper/45">({pct(f.prediction.draw)})</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-paper">
                      {fair(f.prediction.awayWin)} <span className="text-[10px] text-paper/45">({pct(f.prediction.awayWin)})</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-lime">
                      {fair(f.prediction.btts)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-lime">
                      {fair(f.prediction.over25)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
