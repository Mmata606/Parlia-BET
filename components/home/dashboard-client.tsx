'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Layers,
  Search,
  Trophy,
} from 'lucide-react'
import { formatKickoff, pct } from '@/lib/format'
import type { EnrichedFixture, InsiderItem, Matchweek } from '@/lib/types'
import { cn } from '@/lib/utils'
import { TeamLogo } from '../team-logo'

type DashboardClientProps = {
  fixtures: EnrichedFixture[]
  dates: Matchweek['dates']
  leagues: Matchweek['leagues']
  todayKey: string
  defaultDateKey: string
  latestHeadlines: InsiderItem[]
  topPickId: string
  generatedAtLabel: string
}

function splitDateParts(label: string, dateKey: string) {
  const parts = label.trim().split(/\s+/)
  if (parts.length >= 2) {
    return {
      day: parts[0].replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase(),
      num: parts[1].replace(/\D/g, '') || dateKey.slice(-2),
    }
  }
  const dt = new Date(`${dateKey}T12:00:00Z`)
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
  return {
    day: Number.isNaN(dt.getTime()) ? 'DAY' : days[dt.getUTCDay()],
    num: dateKey.slice(-2),
  }
}

export function DashboardClient({
  fixtures,
  dates,
  leagues,
  todayKey,
  defaultDateKey,
  latestHeadlines,
  topPickId,
  generatedAtLabel,
}: DashboardClientProps) {
  const initialDate = dates.some((d) => d.key === todayKey) ? todayKey : defaultDateKey
  const [selectedDateKey, setSelectedDateKey] = useState(initialDate)
  const [selectedLeague, setSelectedLeague] = useState<string>('all')

  const dateFixtures = useMemo(() => {
    const exact = fixtures.filter(
      (fx) => fx.dateKey === selectedDateKey || (selectedDateKey === todayKey && fx.status === 'in'),
    )
    return exact
  }, [fixtures, selectedDateKey, todayKey])

  const leagueCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const fx of dateFixtures) {
      counts.set(fx.leagueSlug, (counts.get(fx.leagueSlug) ?? 0) + 1)
    }
    return counts
  }, [dateFixtures])

  const visibleFixtures = useMemo(() => {
    if (selectedLeague === 'all') return dateFixtures
    return dateFixtures.filter((fx) => fx.leagueSlug === selectedLeague)
  }, [dateFixtures, selectedLeague])

  const cappedFixtures = visibleFixtures.slice(0, 6)
  const hasMore = visibleFixtures.length > 6

  const liveCount = dateFixtures.filter((f) => f.status === 'in').length
  const upcomingCount = dateFixtures.filter((f) => f.status === 'pre').length
  const finishedCount = dateFixtures.filter((f) => f.status === 'post').length

  const spotlight = useMemo(() => {
    const live = fixtures.find((f) => f.status === 'in')
    if (live) return live
    const topOnDate = dateFixtures.find((f) => f.id === topPickId)
    if (topOnDate) return topOnDate
    const highestConfidence = [...dateFixtures].sort(
      (a, b) => b.prediction.banker.probability - a.prediction.banker.probability,
    )[0]
    return highestConfidence ?? fixtures.find((f) => f.id === topPickId) ?? fixtures[0] ?? null
  }, [dateFixtures, fixtures, topPickId])

  const topPicks = useMemo(() => {
    const pool = dateFixtures.length > 0 ? dateFixtures : fixtures
    return [...pool]
      .sort((a, b) => b.prediction.banker.probability - a.prediction.banker.probability)
      .slice(0, 4)
  }, [dateFixtures, fixtures])

  const handleSelectDate = (key: string) => {
    setSelectedDateKey(key)
    setSelectedLeague('all')
  }

  return (
    <div className="space-y-4">
      {/* Compact Header Row — Matches Reference Image 2 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-[-0.04em] text-paper sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-paper/55">
            Updated {generatedAtLabel} SAST · {dateFixtures.length} matches in view
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/search"
            prefetch={false}
            aria-label="Search matches and players"
            className="grid size-9 place-items-center rounded-full border border-white/12 bg-white/[0.06] text-paper/80 transition-colors hover:border-lime/50 hover:text-lime"
          >
            <Search aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href="/standings"
            prefetch={false}
            aria-label="League standings"
            className="grid size-9 place-items-center rounded-full border border-white/12 bg-white/[0.06] text-paper/80 transition-colors hover:border-lime/50 hover:text-lime"
          >
            <Trophy aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href="/card"
            prefetch={false}
            className="glass-lime-slab inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold whitespace-nowrap transition-transform hover:scale-[1.02]"
          >
            <span>All Fixtures</span>
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* Horizontal League Chip Filter Bar — Clean Single Line */}
      <div
        role="tablist"
        aria-label="Filter dashboard by league"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedLeague === 'all'}
          onClick={() => setSelectedLeague('all')}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-bold whitespace-nowrap transition-all',
            selectedLeague === 'all'
              ? 'border-lime/60 bg-lime/15 text-lime shadow-[0_0_20px_-8px_rgb(185_247_24/0.6)]'
              : 'border-white/10 bg-white/[0.04] text-paper/70 hover:border-white/25 hover:text-paper',
          )}
        >
          <span>All Leagues</span>
          <span className="font-mono text-[10px] opacity-75 tabular-nums">{dateFixtures.length}</span>
        </button>

        {leagues.map((league) => {
          const count = leagueCounts.get(league.slug) ?? 0
          if (count === 0) return null
          const active = selectedLeague === league.slug
          return (
            <button
              key={league.slug}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedLeague(league.slug)}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-bold whitespace-nowrap transition-all',
                active
                  ? 'border-lime/60 bg-lime/15 text-lime shadow-[0_0_20px_-8px_rgb(185_247_24/0.6)]'
                  : 'border-white/10 bg-white/[0.04] text-paper/70 hover:border-white/25 hover:text-paper',
              )}
            >
              <span className="font-mono text-[10px] text-lime/90">{league.countryCode}</span>
              <span>{league.shortName}</span>
              <span className="font-mono text-[10px] opacity-65 tabular-nums">{count}</span>
            </button>
          )
        })}
      </div>

      {/* 3-Column Obsidian Frosted-Lime Command Centre */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[276px_1fr_320px]">
        {/* COLUMN 1: Lime-Halo Matchday KPI + Top Model Picks */}
        <div className="space-y-4">
          {/* Signature Reference Image 1 + 2 Frosted Smoked Glass Card with Acid-Lime Glow */}
          <section className="glass-lime-halo rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.12em] text-paper/65">
                MATCHDAY SLATE
              </span>
              <span className="text-[11px] font-semibold text-lime">
                {selectedDateKey === todayKey ? 'Today' : selectedDateKey}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="font-display text-5xl font-extrabold leading-none tracking-[-0.05em] text-paper tabular-nums">
                {dateFixtures.length}
              </span>
              <span className="text-xs font-medium text-paper/65">tracked matches</span>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-3.5 text-left">
              <div>
                <p className="font-mono text-[9.5px] text-paper/50">LIVE</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-lime tabular-nums">
                  {liveCount}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9.5px] text-paper/50">UPCOMING</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-paper tabular-nums">
                  {upcomingCount}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9.5px] text-paper/50">FULL TIME</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-paper/80 tabular-nums">
                  {finishedCount}
                </p>
              </div>
            </div>
          </section>

          {/* Compact Top Angles List (Matches Image 2 left combo list) */}
          <section className="glass-obsidian-card rounded-[26px] p-4">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-paper">
                <Layers aria-hidden="true" className="size-4 text-lime" />
                Top Model Edges
              </h2>
              <Link
                href="/plus-one"
                prefetch={false}
                className="text-[11px] font-semibold text-lime hover:underline"
              >
                All picks
              </Link>
            </div>

            <ul className="mt-3 space-y-2">
              {topPicks.map((fx) => (
                <li key={fx.id}>
                  <Link
                    href={`/match/${fx.id}`}
                    prefetch={false}
                    className="group flex items-center justify-between gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 transition-colors hover:border-lime/40 hover:bg-white/[0.07]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <TeamLogo src={fx.home.logo} name={fx.home.name} size="sm" className="size-6 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-paper group-hover:text-lime">
                          {fx.home.shortName} vs {fx.away.shortName}
                        </p>
                        <p className="truncate text-[10px] text-paper/55">
                          {fx.prediction.banker.shortLabel}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-lime/15 px-2 py-1 font-mono text-[11px] font-bold text-lime tabular-nums">
                      {pct(fx.prediction.banker.probability)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* COLUMN 2: Date Strip + Rich Obsidian Glass Match Cards (No Endless Scroll) */}
        <section className="glass-obsidian rounded-[28px] p-4 sm:p-5">
          {/* Compact 7-Day Horizontal Date Picker — Solid Acid-Lime Active Pill */}
          <div
            aria-label="Select matchday date"
            className="no-scrollbar flex items-center justify-between gap-1.5 overflow-x-auto pb-3 border-b border-white/10"
          >
            {dates.slice(0, 7).map((date) => {
              const { day, num } = splitDateParts(date.shortLabel, date.key)
              const active = date.key === selectedDateKey
              return (
                <button
                  key={date.key}
                  type="button"
                  onClick={() => handleSelectDate(date.key)}
                  aria-pressed={active}
                  className={cn(
                    'flex min-w-[54px] flex-1 flex-col items-center justify-center rounded-2xl px-2 py-2.5 transition-all',
                    active
                      ? 'glass-lime-slab'
                      : 'text-paper/60 hover:bg-white/[0.06] hover:text-paper',
                  )}
                >
                  <span
                    className={cn(
                      'font-mono text-[9.5px] font-medium tracking-[0.08em]',
                      active ? 'text-ink/75' : 'text-paper/45',
                    )}
                  >
                    {date.isToday ? 'TDY' : day}
                  </span>
                  <span className="mt-0.5 font-display text-base font-extrabold leading-none tabular-nums">
                    {num}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Match Cards List (Capped to 6 to end endless scrolling) */}
          {cappedFixtures.length === 0 ? (
            <div className="py-12 text-center">
              <CalendarDays aria-hidden="true" className="mx-auto size-8 text-paper/30" />
              <p className="mt-3 font-display text-base font-bold text-paper">
                No matches on this date
              </p>
              <p className="mt-1 text-xs text-paper/55">
                Pick another day above or open the full Fixtures board.
              </p>
              <Link
                href="/card"
                prefetch={false}
                className="glass-lime-slab mt-4 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold"
              >
                Open Full Fixtures
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {cappedFixtures.map((fixture) => {
                const isLive = fixture.status === 'in'
                const isDone = fixture.status === 'post'
                return (
                  <Link
                    key={fixture.id}
                    href={`/match/${fixture.id}`}
                    prefetch={false}
                    className="group block rounded-[22px] border border-white/10 bg-[#0d120d]/85 p-4 transition-all hover:border-lime/45 hover:bg-[#121912]"
                  >
                    {/* Main Matchup Row (Matches Image 2 center scorecards) */}
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                        <TeamLogo
                          src={fixture.home.logo}
                          name={fixture.home.name}
                          size="md"
                          className="size-9 shrink-0 sm:size-10"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-extrabold text-paper group-hover:text-lime sm:text-[15px]">
                            {fixture.home.shortName}
                          </p>
                          <p className="truncate font-mono text-[10px] text-paper/45">
                            #{fixture.home.rank} · {fixture.home.points} pts
                          </p>
                        </div>
                      </div>

                      <div className="min-w-[82px] text-center">
                        {isLive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-coral px-2 py-0.5 font-mono text-[9px] font-bold text-paper">
                            LIVE · {fixture.progress || 'ON'}
                          </span>
                        ) : isDone ? (
                          <span className="font-mono text-[10px] font-semibold text-paper/50">
                            FULL TIME
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] font-medium text-lime">
                            {formatKickoff(fixture.date)} SAST
                          </span>
                        )}

                        <p
                          className={cn(
                            'mt-1 font-display text-2xl font-extrabold leading-none tracking-[-0.04em] tabular-nums',
                            isLive ? 'text-lime' : 'text-paper',
                          )}
                        >
                          {fixture.homeScore !== null && fixture.awayScore !== null
                            ? `${fixture.homeScore} : ${fixture.awayScore}`
                            : 'vs'}
                        </p>
                      </div>

                      <div className="flex min-w-0 items-center justify-end gap-2.5 text-right sm:gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-extrabold text-paper group-hover:text-lime sm:text-[15px]">
                            {fixture.away.shortName}
                          </p>
                          <p className="truncate font-mono text-[10px] text-paper/45">
                            #{fixture.away.rank} · {fixture.away.points} pts
                          </p>
                        </div>
                        <TeamLogo
                          src={fixture.away.logo}
                          name={fixture.away.name}
                          size="md"
                          className="size-9 shrink-0 sm:size-10"
                        />
                      </div>
                    </div>

                    {/* Compact Footer Line (Zero Pill Clutter) */}
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5 text-[11px] text-paper/55">
                      <span className="truncate">{fixture.leagueShortName}</span>
                      <span className="inline-flex shrink-0 items-center gap-2 font-mono tabular-nums">
                        <span className="text-lime/90">
                          {fixture.prediction.banker.shortLabel} {pct(fixture.prediction.banker.probability)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>xG {fixture.prediction.goals.totalXg.toFixed(1)}</span>
                      </span>
                    </div>
                  </Link>
                )
              })}

              {hasMore && (
                <Link
                  href={`/card?date=${selectedDateKey}`}
                  prefetch={false}
                  className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.04] text-xs font-bold text-paper transition-colors hover:border-lime/50 hover:text-lime"
                >
                  <span>View all {visibleFixtures.length} matches on Fixtures</span>
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              )}
            </div>
          )}
        </section>

        {/* COLUMN 3: Featured Match Spotlight (Image 3 Split Blocks) + Headlines */}
        <div className="space-y-4">
          {spotlight && (
            <section className="glass-lime-halo rounded-[26px] p-5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em]',
                    spotlight.status === 'in'
                      ? 'bg-coral text-paper'
                      : 'glass-lime-slab',
                  )}
                >
                  <Activity aria-hidden="true" className="size-3" />
                  {spotlight.status === 'in' ? 'Live Spotlight' : 'Featured Match'}
                </span>
                <span className="truncate font-mono text-[10px] text-paper/60">
                  {spotlight.leagueShortName}
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2">
                <div className="flex flex-col items-center text-center">
                  <TeamLogo src={spotlight.home.logo} name={spotlight.home.name} size="lg" className="size-12" />
                  <span className="mt-2 max-w-[92px] truncate text-xs font-bold text-paper">
                    {spotlight.home.shortName}
                  </span>
                </div>

                <div className="text-center">
                  <p className="font-display text-3xl font-extrabold leading-none tracking-[-0.04em] text-paper tabular-nums">
                    {spotlight.homeScore !== null && spotlight.awayScore !== null
                      ? `${spotlight.homeScore}:${spotlight.awayScore}`
                      : `${spotlight.prediction.goals.predictedHome}:${spotlight.prediction.goals.predictedAway}`}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-lime">
                    {spotlight.status === 'pre'
                      ? `${formatKickoff(spotlight.date)} SAST`
                      : spotlight.status === 'post'
                        ? 'Final'
                        : spotlight.progress || 'Live'}
                  </p>
                </div>

                <div className="flex flex-col items-center text-center">
                  <TeamLogo src={spotlight.away.logo} name={spotlight.away.name} size="lg" className="size-12" />
                  <span className="mt-2 max-w-[92px] truncate text-xs font-bold text-paper">
                    {spotlight.away.shortName}
                  </span>
                </div>
              </div>

              {/* 3-Box 1 / X / 2 Split — Inspired by Reference Image 3 */}
              <div className="mt-5 grid grid-cols-3 gap-2">
                {[
                  {
                    label: spotlight.home.abbreviation || 'H',
                    val: spotlight.prediction.homeWin,
                    fav: spotlight.prediction.banker.side === 'home',
                  },
                  {
                    label: 'DRAW',
                    val: spotlight.prediction.draw,
                    fav: spotlight.prediction.banker.side === 'draw',
                  },
                  {
                    label: spotlight.away.abbreviation || 'A',
                    val: spotlight.prediction.awayWin,
                    fav: spotlight.prediction.banker.side === 'away',
                  },
                ].map((cell) => (
                  <div
                    key={cell.label}
                    className={cn(
                      'rounded-2xl px-2 py-2.5 text-center',
                      cell.fav
                        ? 'glass-lime-slab'
                        : 'border border-white/12 bg-white/[0.06] text-paper',
                    )}
                  >
                    <p
                      className={cn(
                        'font-display text-sm font-extrabold tabular-nums',
                        cell.fav ? 'text-ink' : 'text-paper',
                      )}
                    >
                      {pct(cell.val)}
                    </p>
                    <p
                      className={cn(
                        'mt-0.5 truncate font-mono text-[9.5px]',
                        cell.fav ? 'text-ink/75' : 'text-paper/55',
                      )}
                    >
                      {cell.label}
                    </p>
                  </div>
                ))}
              </div>

              <Link
                href={`/match/${spotlight.id}`}
                prefetch={false}
                className="mt-4 flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-white/15 bg-black/55 text-xs font-bold text-paper transition-colors hover:border-lime hover:text-lime"
              >
                Open Match Centre
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </section>
          )}

          {/* Compact Latest Headlines (4 items only) */}
          <section className="glass-obsidian-card rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <h2 className="font-display text-sm font-extrabold text-paper">
                Latest Headlines
              </h2>
              <Link
                href="/wire"
                prefetch={false}
                className="text-[11px] font-semibold text-lime hover:underline"
              >
                All news
              </Link>
            </div>

            {latestHeadlines.length === 0 ? (
              <p className="mt-3 text-xs text-paper/55">
                No fresh headlines right now. Check News Wire for updates.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-white/[0.08]">
                {latestHeadlines.slice(0, 4).map((item) => {
                  const safeUrl = /^https?:\/\//i.test(item.url) ? item.url : '/wire'
                  return (
                    <li key={item.id}>
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block py-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] text-paper/45">
                          <span className="truncate font-mono">
                            {item.source} · {item.timeLabel}
                          </span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-lime opacity-70 group-hover:opacity-100"
                          />
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-paper group-hover:text-lime">
                          {item.title}
                        </p>
                      </a>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
