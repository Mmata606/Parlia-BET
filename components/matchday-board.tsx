'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, Search, X } from 'lucide-react'
import {
  formatLongDate,
  formatShortDate,
  formatUpdatedAt,
} from '@/lib/format'
import type { BoardFixture, Matchweek } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useAppSettings } from '@/lib/settings'
import { FixtureRow } from './fixture-row'

type BoardProps = {
  fixtures: BoardFixture[]
  dates: Matchweek['dates']
  leagues: Matchweek['leagues']
  defaultDateKey: string
  initialDateKey?: string
  initialLeague?: string
  generatedAt: string
  dataMode: 'live' | 'snapshot'
  dataNote: string
}

type FixtureGroup = {
  key: string
  eyebrow: string
  title: string
  meta: string
  fixtures: BoardFixture[]
  showLeague: boolean
}

function matchesQuery(fixture: BoardFixture, query: string) {
  const haystack = [
    fixture.home.name,
    fixture.home.shortName,
    fixture.away.name,
    fixture.away.shortName,
    fixture.leagueShortName,
    fixture.leagueCode,
    fixture.venue,
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(query)
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card'

export function MatchdayBoard({
  fixtures,
  dates,
  leagues,
  defaultDateKey,
  initialDateKey,
  initialLeague,
  generatedAt,
  dataMode,
  dataNote,
}: BoardProps) {
  const router = useRouter()
  const { settings } = useAppSettings()
  const resolvedInitialDate =
    initialDateKey && dates.some((date) => date.key === initialDateKey)
      ? initialDateKey
      : defaultDateKey
  const [selectedDateKey, setSelectedDateKey] = useState(resolvedInitialDate)
  const [selectedLeague, setSelectedLeague] = useState(
    initialLeague || 'all',
  )
  const [leagueTouched, setLeagueTouched] = useState(Boolean(initialLeague))
  const [query, setQuery] = useState('')
  const [isRefreshing, startRefresh] = useTransition()

  const activeLeaguePref =
    !leagueTouched && !initialLeague && settings.defaultLeague !== 'all'
      ? settings.defaultLeague
      : selectedLeague

  const activeDateKey = dates.some((date) => date.key === selectedDateKey)
    ? selectedDateKey
    : defaultDateKey
  const activeDate = dates.find((date) => date.key === activeDateKey)
  const normalizedQuery = query.trim().toLowerCase()
  const isSearching = normalizedQuery.length > 0

  const { scopeFixtures, groups, leagueOptions, effectiveLeague } = useMemo(() => {
    const queryMatches = fixtures.filter((fixture) => {
      if (!isSearching) return true
      return matchesQuery(fixture, normalizedQuery)
    })

    const baseScope = isSearching
      ? queryMatches
      : fixtures.filter((fixture) => fixture.dateKey === activeDateKey)

    const leagueCounts = new Map<string, number>()
    for (const fixture of baseScope) {
      leagueCounts.set(
        fixture.leagueSlug,
        (leagueCounts.get(fixture.leagueSlug) ?? 0) + 1,
      )
    }

    const availableLeagues = leagues
      .filter((league) => (leagueCounts.get(league.slug) ?? 0) > 0)
      .map((league) => ({
        ...league,
        count: leagueCounts.get(league.slug) ?? 0,
      }))

    const leagueIsAvailable =
      activeLeaguePref !== 'all' && leagueCounts.has(activeLeaguePref)
    const leagueFilter = leagueIsAvailable ? activeLeaguePref : 'all'

    const visible = baseScope.filter(
      (fixture) => leagueFilter === 'all' || fixture.leagueSlug === leagueFilter,
    )

    const groupMap = new Map<string, FixtureGroup>()

    if (isSearching) {
      for (const fixture of visible) {
        const existing = groupMap.get(fixture.dateKey)
        if (existing) {
          existing.fixtures.push(fixture)
          existing.meta = `${existing.fixtures.length} fixtures · across the card`
        } else {
          groupMap.set(fixture.dateKey, {
            key: fixture.dateKey,
            eyebrow: formatShortDate(fixture.dateKey).toUpperCase(),
            title: formatLongDate(fixture.dateKey),
            meta: '1 fixture · across the card',
            fixtures: [fixture],
            showLeague: true,
          })
        }
      }
    } else {
      for (const fixture of visible) {
        const existing = groupMap.get(fixture.leagueSlug)
        if (existing) {
          existing.fixtures.push(fixture)
        } else {
          const league = leagues.find((item) => item.slug === fixture.leagueSlug)
          groupMap.set(fixture.leagueSlug, {
            key: fixture.leagueSlug,
            eyebrow: league?.countryCode || fixture.leagueCode,
            title: league?.shortName || fixture.leagueShortName,
            meta: '',
            fixtures: [fixture],
            showLeague: false,
          })
        }
      }
      for (const group of groupMap.values()) {
        const averageXg =
          group.fixtures.reduce((sum, fixture) => sum + fixture.totalXg, 0) /
          group.fixtures.length
        group.meta = `${group.fixtures.length} ${
          group.fixtures.length === 1 ? 'fixture' : 'fixtures'
        } · avg xG ${averageXg.toFixed(2)}`
      }
    }

    const leagueOrder = new Map(leagues.map((league, index) => [league.slug, index]))
    const orderedGroups = isSearching
      ? [...groupMap.values()]
      : [...groupMap.values()].sort(
          (a, b) =>
            (leagueOrder.get(a.key) ?? 99) - (leagueOrder.get(b.key) ?? 99),
        )

    return {
      scopeFixtures: baseScope,
      groups: orderedGroups,
      leagueOptions: availableLeagues,
      effectiveLeague: leagueFilter,
    }
  }, [activeDateKey, activeLeaguePref, fixtures, isSearching, leagues, normalizedQuery])

  const handleDateChange = (key: string) => {
    setSelectedDateKey(key)
    setSelectedLeague('all')
    setLeagueTouched(true)
    setQuery('')
  }

  const resetView = () => {
    if (isSearching) {
      setQuery('')
      return
    }
    setSelectedLeague('all')
    setLeagueTouched(true)
    setSelectedDateKey(defaultDateKey)
  }

  const handleRefresh = () => {
    startRefresh(() => {
      router.refresh()
    })
  }

  return (
    <section
      id="fixtures"
      aria-labelledby="fixtures-title"
      className="scroll-mt-20 overflow-x-clip rounded-xl border border-ink/15 bg-card paper-shadow sm:rounded-3xl"
    >
      {/* Prominent yet ultra-compact dark-green Matchday Desk header */}
      <div className="bg-ink px-2.5 py-1.5 text-paper sm:px-5 sm:py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex shrink-0 items-center rounded bg-lime px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase leading-none tracking-[0.12em] text-ink sm:text-[9px]">
              Matchday Desk
            </span>
            <h2
              id="fixtures-title"
              className="truncate font-display text-[15px] font-extrabold leading-none tracking-[-0.03em] text-paper sm:text-xl"
            >
              Read the whole matchday.
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden font-mono text-[9.5px] uppercase tracking-[0.08em] text-paper/65 sm:inline">
              Updated {formatUpdatedAt(generatedAt)} SAST
            </span>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label={isRefreshing ? 'Syncing fixtures' : 'Refresh fixtures'}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded-full border border-paper/20 bg-paper/10 px-2 text-[10.5px] font-bold text-paper transition-colors hover:bg-lime hover:text-ink disabled:cursor-wait disabled:opacity-70 sm:h-7 sm:gap-1.5 sm:px-2.5 sm:text-[11px]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
              )}
            >
              <RefreshCw
                aria-hidden="true"
                className={cn('size-3', isRefreshing && 'animate-spin')}
              />
              <span className="hidden min-[390px]:inline">
                {isRefreshing ? 'Syncing' : 'Refresh'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Ultra-compact controls strip: horizontal dates + horizontal competitions + slim search */}
      <div className="border-b border-ink/10 bg-card/96 px-2 py-1.5 backdrop-blur-md md:sticky md:top-[92px] md:z-30 sm:px-5 sm:py-2.5">
        {/* Horizontally scrollable compact date selector */}
        <div
          role="group"
          aria-label="Choose match date"
          className="no-scrollbar flex flex-nowrap gap-1 overflow-x-auto sm:gap-1.5"
        >
          {dates.map((date) => {
            const active = date.key === activeDateKey
            const [weekday, day] = date.label.split(' ')
            return (
              <button
                key={date.key}
                type="button"
                aria-pressed={active}
                aria-label={`${date.isToday ? 'Today' : weekday} ${day}: ${date.count} ${date.count === 1 ? 'fixture' : 'fixtures'}`}
                onClick={() => handleDateChange(date.key)}
                className={cn(
                  'inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border px-2 text-center transition-colors sm:h-auto sm:min-w-[68px] sm:flex-col sm:gap-0.5 sm:rounded-xl sm:px-2.5 sm:py-1.5',
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink/12 bg-background/75 text-ink hover:border-ink/30 hover:bg-secondary/70',
                  focusRing,
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[8.5px] font-bold uppercase leading-none tracking-[0.08em]',
                    active ? 'text-lime' : 'text-muted-foreground',
                  )}
                >
                  {date.isToday ? 'Today' : weekday}
                </span>
                <span className="flex items-baseline gap-1 leading-none">
                  <span className="font-display text-[13px] font-extrabold leading-none tabular-nums tracking-[-0.02em] sm:text-[15px]">
                    {day}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[8.5px] font-medium leading-none tabular-nums',
                      active ? 'text-paper/70' : 'text-muted-foreground',
                    )}
                  >
                    {date.count}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Compact horizontal competition filter pills + slim search bar */}
        <div className="mt-1.5 flex flex-col gap-1 md:mt-2 md:flex-row md:items-center md:justify-between md:gap-2.5">
          <div
            role="group"
            aria-label="Filter by competition"
            className="no-scrollbar flex flex-nowrap gap-1 overflow-x-auto md:min-w-0 md:flex-1 sm:gap-1.5"
          >
            <button
              type="button"
              aria-pressed={effectiveLeague === 'all'}
              onClick={() => {
                setSelectedLeague('all')
                setLeagueTouched(true)
              }}
              className={cn(
                'inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-[10.5px] font-bold transition-colors sm:h-7 sm:gap-1.5 sm:px-2.5 sm:text-[11.5px]',
                effectiveLeague === 'all'
                  ? 'border-ink bg-ink text-lime'
                  : 'border-ink/12 bg-background/75 text-ink/85 hover:border-ink/30 hover:bg-secondary',
                focusRing,
              )}
            >
              All
              <span
                className={cn(
                  'font-mono text-[9px] font-normal tabular-nums',
                  effectiveLeague === 'all' ? 'text-lime/80' : 'text-muted-foreground',
                )}
              >
                {scopeFixtures.length}
              </span>
            </button>
            {leagueOptions.map((league) => {
              const active = effectiveLeague === league.slug
              return (
                <button
                  key={league.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedLeague(league.slug)
                    setLeagueTouched(true)
                  }}
                  className={cn(
                    'inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-[10.5px] font-bold transition-colors sm:h-7 sm:gap-1.5 sm:px-2.5 sm:text-[11.5px]',
                    active
                      ? 'border-ink bg-ink text-lime'
                      : 'border-ink/12 bg-background/75 text-ink/85 hover:border-ink/30 hover:bg-secondary',
                    focusRing,
                  )}
                >
                  {league.shortName}
                  <span
                    className={cn(
                      'font-mono text-[9px] font-normal tabular-nums',
                      active ? 'text-lime/80' : 'text-muted-foreground',
                    )}
                  >
                    {league.count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="relative w-full shrink-0 md:w-[220px]">
            <label htmlFor="fixture-search" className="sr-only">
              Search teams, competitions or venues
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground sm:size-3.5"
            />
            <input
              id="fixture-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search teams, leagues, venues"
              autoComplete="off"
              className="h-7 w-full rounded-full border border-ink/12 bg-background/75 pl-7 pr-7 text-[11.5px] text-ink placeholder:text-muted-foreground/75 focus:border-ink/35 focus:outline-none focus:ring-2 focus:ring-lime/50 sm:h-8 sm:pl-8 sm:pr-8 sm:text-xs [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-0.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Slim single-line status strip — never wraps on narrow screens */}
      <div className="flex items-center justify-between gap-2 border-b border-ink/10 bg-secondary/45 px-2.5 py-1 text-[10px] text-muted-foreground sm:px-5 sm:py-1.5 sm:text-[10.5px]">
        <span className="truncate">
          {isSearching ? (
            <>
              Search:{' '}
              <span className="font-semibold text-ink">
                &ldquo;{query.trim()}&rdquo;
              </span>
            </>
          ) : (
            <>
              {activeDate?.isToday ? 'Today' : 'Next up'} ·{' '}
              <span className="font-semibold text-ink">
                {formatLongDate(activeDateKey)}
              </span>
            </>
          )}
        </span>
        <span className="shrink-0 whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.06em]">
          <span className="sm:hidden">{formatUpdatedAt(generatedAt)} SAST</span>
          <span className="hidden sm:inline">Model probs, not odds</span>
        </span>
      </div>

      {dataMode === 'snapshot' ? (
        <div
          role="status"
          className="border-b border-destructive/25 bg-destructive/10 px-2.5 py-1.5 text-[11px] leading-snug text-ink sm:px-5 sm:py-2"
        >
          {dataNote}
        </div>
      ) : null}

      {groups.length > 0 ? (
        <div>
          {groups.map((group) => (
            <div key={group.key}>
              <div className="flex items-center justify-between gap-2 border-b border-ink/10 bg-secondary/80 px-2.5 py-1 sm:px-5 sm:py-1.5">
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                  <span className="inline-flex h-4 min-w-7 shrink-0 items-center justify-center rounded bg-ink px-1 font-mono text-[8px] font-bold uppercase tracking-[0.08em] text-lime sm:h-5 sm:min-w-8 sm:rounded-md sm:px-1.5 sm:text-[8.5px]">
                    {group.eyebrow}
                  </span>
                  <h3 className="truncate font-display text-[13px] font-extrabold leading-none tracking-[-0.02em] sm:text-[16px]">
                    {group.title}
                  </h3>
                </div>
                <p className="shrink-0 whitespace-nowrap font-mono text-[8.5px] uppercase tracking-[0.06em] tabular-nums text-muted-foreground sm:text-[9px]">
                  {group.meta}
                </p>
              </div>
              <div>
                {group.fixtures.map((fixture) => (
                  <FixtureRow
                    key={fixture.id}
                    fixture={fixture}
                    showLeague={group.showLeague}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="border-t border-ink/10 px-5 py-16 text-center sm:px-6">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-ink">
            <Search aria-hidden="true" className="size-5" />
          </div>
          <h3 className="mt-4 text-balance font-display text-2xl font-extrabold tracking-[-0.04em]">
            No fixtures in this slice.
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
            {isSearching
              ? `Nothing matched “${query.trim()}”. Try a club name, a competition, or clear the search to see the whole card.`
              : 'Try another date or competition filter to bring the card back.'}
          </p>
          <button
            type="button"
            onClick={resetView}
            className={cn(
              'mt-5 inline-flex h-10 items-center justify-center rounded-full bg-ink px-5 text-sm font-bold text-lime transition-transform hover:-translate-y-0.5',
              focusRing,
            )}
          >
            Reset view
          </button>
        </div>
      )}
    </section>
  )
}
