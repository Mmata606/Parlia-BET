import type { Metadata } from 'next'
import Link from 'next/link'
import { BarChart3 } from 'lucide-react'
import { PerformanceMetricsCarousel } from '@/components/immersive/page-carousels'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getMatchweek } from '@/lib/feed'
import { formatShortDate, pct } from '@/lib/format'

export const revalidate = 180

export const metadata: Metadata = {
  title: 'Statistics — expected goals & market insights',
  description: 'Verified matchweek statistical leaders across expected goals, BTTS likelihood, and balanced fixtures.',
}

export default async function StatisticsPage() {
  const matchweek = await getMatchweek()
  const pool = matchweek.fixtures.filter((f) => f.status !== 'post')
  const list = pool.length ? pool : matchweek.fixtures

  const avgXg = list.length
    ? list.reduce((acc, f) => acc + f.prediction.goals.totalXg, 0) / list.length
    : 0
  const avgBtts = list.length
    ? list.reduce((acc, f) => acc + f.prediction.btts, 0) / list.length
    : 0
  const highestXg = [...list].sort((a, b) => b.prediction.goals.totalXg - a.prediction.goals.totalXg).slice(0, 6)
  const highestBtts = [...list].sort((a, b) => b.prediction.btts - a.prediction.btts).slice(0, 6)
  const strongBankers = [...list].sort((a, b) => b.prediction.banker.probability - a.prediction.banker.probability).slice(0, 6)

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            <BarChart3 aria-hidden="true" className="size-3.5" />
            Matchday Statistics
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            Modelled statistical leaders
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-paper/65">
            Live aggregates calculated across the {list.length} active fixtures on the current ParliaBet card.
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-paper/10 bg-black/25 px-4 py-3">
              <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/50">Active fixtures</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-paper">{list.length}</dd>
            </div>
            <div className="rounded-2xl border border-paper/10 bg-black/25 px-4 py-3">
              <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/50">Avg total xG</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-lime">{avgXg.toFixed(2)}</dd>
            </div>
            <div className="rounded-2xl border border-paper/10 bg-black/25 px-4 py-3">
              <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/50">Avg BTTS probability</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-paper">{pct(avgBtts)}</dd>
            </div>
          </dl>
        </section>

        <div className="rounded-3xl bg-card p-1 text-ink">
          <PerformanceMetricsCarousel
            metrics={[
              { id: 'stat-xg', label: 'Average xG per match', value: avgXg.toFixed(2), sub: `Across ${list.length} fixtures` },
              { id: 'stat-btts', label: 'Average BTTS', value: pct(avgBtts), sub: 'Both teams to score likelihood' },
              {
                id: 'stat-top',
                label: 'Highest xG game',
                value: highestXg[0] ? highestXg[0].prediction.goals.totalXg.toFixed(2) : '—',
                sub: highestXg[0] ? `${highestXg[0].home.shortName} v ${highestXg[0].away.shortName}` : 'No data',
              },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {[
            { title: 'Highest expected goals', items: highestXg, fmt: (f: (typeof list)[number]) => `${f.prediction.goals.totalXg.toFixed(2)} xG` },
            { title: 'Highest BTTS likelihood', items: highestBtts, fmt: (f: (typeof list)[number]) => pct(f.prediction.btts) },
            { title: 'Strongest 1X2 edges', items: strongBankers, fmt: (f: (typeof list)[number]) => `${f.prediction.banker.shortLabel} ${pct(f.prediction.banker.probability)}` },
          ].map((col) => (
            <section key={col.title} className="glass-obsidian-card rounded-3xl p-5">
              <h2 className="font-display text-lg font-extrabold text-paper">{col.title}</h2>
              <ul className="mt-3 divide-y divide-paper/10">
                {col.items.map((f) => (
                  <li key={f.id}>
                    <Link href={`/match/${f.id}`} prefetch={false} className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-lime">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-paper">{f.home.shortName} v {f.away.shortName}</p>
                        <p className="text-[11px] text-paper/50">{f.leagueShortName} · {formatShortDate(f.dateKey)}</p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold text-lime tabular-nums">{col.fmt(f)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
