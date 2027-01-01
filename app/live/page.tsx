import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Activity } from 'lucide-react'
import { LiveIndicator } from '@/components/immersive/live-indicator'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { TeamLogo } from '@/components/team-logo'
import { getMatchweek } from '@/lib/feed'
import { formatKickoff, formatUpdatedAt, pct } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Live Scores — active matches & real-time updates',
  description: 'Live football matches currently in play across tracked competitions with real scores and match centre links.',
}

export default async function LiveScoresPage() {
  const matchweek = await getMatchweek()
  const live = matchweek.fixtures.filter((f) => f.status === 'in')
  const todayRecent = matchweek.fixtures
    .filter((f) => f.dateKey === matchweek.todayKey && f.status === 'post')
    .slice(0, 12)
  const todayNext = matchweek.fixtures
    .filter((f) => f.dateKey === matchweek.todayKey && f.status === 'pre')
    .slice(0, 12)

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
                <Activity aria-hidden="true" className="size-3.5" />
                Live Scores
              </p>
              <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
                {live.length} {live.length === 1 ? 'match' : 'matches'} in play
              </h1>
              <p className="mt-1 text-xs text-paper/60">
                Updated {formatUpdatedAt(matchweek.generatedAt)} SAST · No simulated scores or delayed labels disguised as live.
              </p>
            </div>
            <Link
              href="/fixtures"
              prefetch={false}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-lime px-4 text-xs font-extrabold text-ink"
            >
              Full fixtures
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          {live.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-paper/10 bg-black/25 p-6 text-center text-sm text-paper/70">
              No fixtures are currently in play on the active feed. Upcoming kick-offs for today are listed below.
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-paper/10 overflow-hidden rounded-2xl border border-paper/10 bg-black/30">
              {live.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/match/${f.id}`}
                    prefetch={false}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-paper/[0.06]"
                  >
                    <div className="w-20 shrink-0">
                      <LiveIndicator label={f.progress || 'Live'} />
                      <p className="mt-1 truncate text-[10px] text-paper/50">{f.leagueShortName}</p>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <TeamLogo src={f.home.logo} name={f.home.name} size="sm" className="size-4" />
                        <span className="truncate text-sm font-bold text-paper">{f.home.shortName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <TeamLogo src={f.away.logo} name={f.away.name} size="sm" className="size-4" />
                        <span className="truncate text-sm font-bold text-paper/85">{f.away.shortName}</span>
                      </div>
                    </div>
                    <div className="space-y-1 text-right font-mono text-base font-extrabold tabular-nums text-lime">
                      <div>{f.homeScore ?? 0}</div>
                      <div>{f.awayScore ?? 0}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="glass-obsidian-card rounded-3xl p-5">
            <h2 className="font-display text-lg font-extrabold text-paper">Upcoming today</h2>
            {todayNext.length === 0 ? (
              <p className="mt-3 text-xs text-paper/60">No more kick-offs remaining today.</p>
            ) : (
              <ul className="mt-3 divide-y divide-paper/10">
                {todayNext.map((f) => (
                  <li key={f.id}>
                    <Link href={`/match/${f.id}`} prefetch={false} className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-lime">
                      <span className="truncate font-semibold">{f.home.shortName} v {f.away.shortName}</span>
                      <span className="shrink-0 font-mono text-xs text-lime tabular-nums">
                        {formatKickoff(f.date)} · {pct(f.prediction.banker.probability)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="glass-obsidian-card rounded-3xl p-5">
            <h2 className="font-display text-lg font-extrabold text-paper">Today&apos;s full-time results</h2>
            {todayRecent.length === 0 ? (
              <p className="mt-3 text-xs text-paper/60">No finished matches recorded today yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-paper/10">
                {todayRecent.map((f) => (
                  <li key={f.id}>
                    <Link href={`/match/${f.id}`} prefetch={false} className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-lime">
                      <span className="truncate font-semibold">{f.home.shortName} v {f.away.shortName}</span>
                      <span className="shrink-0 font-mono text-xs font-bold text-paper tabular-nums">
                        FT {f.homeScore ?? 0}–{f.awayScore ?? 0}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
