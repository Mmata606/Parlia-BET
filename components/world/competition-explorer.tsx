'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowDownAZ,
  CalendarDays,
  ChevronRight,
  Globe2,
  Loader2,
  Search,
  Trophy,
} from 'lucide-react'
import type {
  CompetitionCategory,
  CompetitionGroupByContinent,
  Continent,
  CoverageSummary,
  FixtureWindow,
  MatchdayGroup,
  WorldCompetition,
} from '@/lib/world/types'
import { cn } from '@/lib/utils'
import { WorldFixtureRow } from './world-fixture-row'

type TabMode = 'directory' | FixtureWindow

type ExplorerProps = {
  competitions: WorldCompetition[]
  coverage: CoverageSummary
  continents: Continent[]
  categories: CompetitionCategory[]
}

const TABS: Array<{ id: TabMode; label: string }> = [
  { id: 'directory', label: 'Directory' },
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
]

function CoverageBadge({ coverage }: { coverage: WorldCompetition['coverage'] }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em]',
        coverage === 'complete'
          ? 'bg-lime text-ink'
          : coverage === 'partial'
            ? 'bg-secondary text-ink'
            : 'bg-destructive/15 text-destructive',
      )}
    >
      {coverage}
    </span>
  )
}

export function CompetitionExplorer({
  competitions,
  coverage,
  continents,
  categories,
}: ExplorerProps) {
  const [tab, setTab] = useState<TabMode>('directory')
  const [query, setQuery] = useState('')
  const [continent, setContinent] = useState<string>('all')
  const [country, setCountry] = useState<string>('all')
  const [category, setCategory] = useState<string>('all')
  const [sortAz, setSortAz] = useState(false)

  const [fixturesLoading, setFixturesLoading] = useState(false)
  const [fixturesError, setFixturesError] = useState<string | null>(null)
  const [matchdays, setMatchdays] = useState<MatchdayGroup[]>([])
  const [fixturesNotice, setFixturesNotice] = useState<string | null>(null)
  const [fixturesUpdatedAt, setFixturesUpdatedAt] = useState<string | null>(null)
  const [fixturesFreshness, setFixturesFreshness] = useState<'live' | 'cached' | 'unavailable' | null>(null)

  const availableCountries = useMemo(() => {
    const base =
      continent === 'all'
        ? competitions
        : competitions.filter((c) => c.continent === continent)
    return [...new Set(base.map((c) => c.country))].sort((a, b) => a.localeCompare(b))
  }, [competitions, continent])

  useEffect(() => {
    if (country !== 'all' && !availableCountries.includes(country)) {
      setCountry('all')
    }
  }, [availableCountries, country])

  const filteredCompetitions = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = competitions.filter((c) => {
      if (continent !== 'all' && c.continent !== continent) return false
      if (country !== 'all' && c.country !== country) return false
      if (category !== 'all' && c.category !== category) return false
      if (q) {
        const hay = `${c.name} ${c.shortName} ${c.country} ${c.continent} ${c.category} ${c.id}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    return sortAz ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list
  }, [competitions, continent, country, category, query, sortAz])

  const hierarchy = useMemo<CompetitionGroupByContinent[]>(() => {
    const byContinent = new Map<Continent, Map<string, WorldCompetition[]>>()
    for (const c of filteredCompetitions) {
      if (!byContinent.has(c.continent)) byContinent.set(c.continent, new Map())
      const cm = byContinent.get(c.continent)!
      if (!cm.has(c.country)) cm.set(c.country, [])
      cm.get(c.country)!.push(c)
    }
    return continents
      .filter((cont) => byContinent.has(cont))
      .map((cont) => {
        const cm = byContinent.get(cont)!
        const countries = [...cm.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([ctry, comps]) => ({
            country: ctry,
            countryCode: comps[0]?.countryCode ?? '',
            competitions: [...comps].sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name)),
          }))
        return {
          continent: cont,
          countries,
          totalCompetitions: countries.reduce((sum, x) => sum + x.competitions.length, 0),
        }
      })
  }, [filteredCompetitions, continents])

  useEffect(() => {
    if (tab === 'directory') return
    let cancelled = false
    const controller = new AbortController()

    async function load() {
      setFixturesLoading(true)
      setFixturesError(null)
      try {
        const params = new URLSearchParams({ window: tab })
        if (continent !== 'all') params.set('continent', continent)
        if (country !== 'all') params.set('country', country)
        if (query.trim()) params.set('q', query.trim())
        const res = await fetch(`/api/world/fixtures?${params.toString()}`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = (await res.json()) as {
          matchdays: MatchdayGroup[]
          notice: string | null
          updatedAt: string
          freshness: 'live' | 'cached' | 'unavailable'
        }
        if (cancelled) return
        setMatchdays(json.matchdays ?? [])
        setFixturesNotice(json.notice ?? null)
        setFixturesUpdatedAt(json.updatedAt ?? null)
        setFixturesFreshness(json.freshness ?? null)
      } catch (err) {
        if (cancelled) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        setFixturesError('Could not load fixtures right now. Please try again in a moment.')
      } finally {
        if (!cancelled) setFixturesLoading(false)
      }
    }

    const timer = window.setTimeout(load, 180)
    return () => {
      cancelled = true
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [tab, continent, country, query])

  const resetFilters = () => {
    setQuery('')
    setContinent('all')
    setCountry('all')
    setCategory('all')
    setSortAz(false)
  }

  return (
    <div className="space-y-5">
      {/* Mode tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Explorer view"
          className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
        >
          {TABS.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-ink bg-ink text-lime'
                    : 'border-ink/15 bg-card text-ink hover:bg-secondary',
                )}
              >
                {item.id === 'directory' ? (
                  <Globe2 aria-hidden="true" className="size-3.5" />
                ) : (
                  <CalendarDays aria-hidden="true" className="size-3.5" />
                )}
                {item.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => setSortAz((v) => !v)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            sortAz
              ? 'border-ink bg-lime text-ink'
              : 'border-ink/15 bg-card text-ink hover:bg-secondary',
          )}
        >
          <ArrowDownAZ aria-hidden="true" className="size-3.5" />
          Browse A–Z
        </button>
      </div>

      {/* Filters bar */}
      <section
        aria-label="Competition filters"
        className="rounded-3xl border border-ink/10 bg-card p-4 paper-shadow sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <label className="relative block sm:col-span-2 lg:col-span-4">
            <span className="sr-only">Search country or competition</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country, league, cup…"
              className="h-11 w-full rounded-xl border border-ink/15 bg-background pl-10 pr-3 text-sm text-ink placeholder:text-muted-foreground focus:border-ink focus:outline-none focus:ring-2 focus:ring-lime"
            />
          </label>

          <label className="block lg:col-span-3">
            <span className="sr-only">Filter by continent</span>
            <select
              value={continent}
              onChange={(e) => setContinent(e.target.value)}
              className="h-11 w-full rounded-xl border border-ink/15 bg-background px-3 text-sm font-semibold text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-lime"
            >
              <option value="all">All continents</option>
              {continents.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block lg:col-span-3">
            <span className="sr-only">Filter by country</span>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="h-11 w-full rounded-xl border border-ink/15 bg-background px-3 text-sm font-semibold text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-lime"
            >
              <option value="all">All countries ({availableCountries.length})</option>
              {availableCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block lg:col-span-2">
            <span className="sr-only">Filter by type</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-xl border border-ink/15 bg-background px-3 text-sm font-semibold text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-lime"
            >
              <option value="all">All types</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
          <span>
            {filteredCompetitions.length} of {coverage.total} verified competitions · {coverage.complete} complete · {coverage.partial} partial
          </span>
          {(query || continent !== 'all' || country !== 'all' || category !== 'all' || sortAz) ? (
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-ink underline underline-offset-2 hover:text-moss"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </section>

      {/* DIRECTORY VIEW */}
      {tab === 'directory' ? (
        filteredCompetitions.length === 0 ? (
          <div className="rounded-3xl border border-ink/10 bg-card p-8 text-center paper-shadow">
            <Trophy aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
            <h2 className="mt-3 font-display text-xl font-extrabold text-ink">
              No matching competitions
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Try another country or competition name, or reset your active filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-full bg-ink px-4 py-2 text-xs font-bold text-lime hover:bg-moss"
            >
              Show all verified competitions
            </button>
          </div>
        ) : sortAz ? (
          <section className="rounded-3xl border border-ink/10 bg-card p-4 paper-shadow sm:p-6">
            <h2 className="mb-4 font-display text-xl font-extrabold tracking-[-0.03em] text-ink">
              Alphabetical directory (A–Z)
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCompetitions.map((comp) => (
                <Link
                  key={comp.id}
                  href={`/competitions/${encodeURIComponent(comp.id)}`}
                  prefetch={false}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-background/70 px-3.5 py-3 transition-colors hover:border-ink/25 hover:bg-secondary/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{comp.name}</p>
                    <p className="truncate font-mono text-[10px] text-muted-foreground">
                      {comp.country} · {comp.category}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <CoverageBadge coverage={comp.coverage} />
                    <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground group-hover:text-ink" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : (
          <div className="space-y-5">
            {hierarchy.map((contGroup) => (
              <section
                key={contGroup.continent}
                className="overflow-hidden rounded-3xl border border-ink/10 bg-card paper-shadow"
              >
                <div className="flex items-center justify-between gap-3 bg-ink px-5 py-3.5 text-paper">
                  <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] sm:text-xl">
                    {contGroup.continent}
                  </h2>
                  <span className="rounded-full bg-lime px-2.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                    {contGroup.totalCompetitions} {contGroup.totalCompetitions === 1 ? 'competition' : 'competitions'}
                  </span>
                </div>

                <div className="divide-y divide-ink/8 p-4 sm:p-5">
                  {contGroup.countries.map((ctryGroup) => (
                    <div key={ctryGroup.country} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="mb-2.5 flex items-center gap-2">
                        <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                          {ctryGroup.countryCode}
                        </span>
                        <h3 className="text-sm font-extrabold text-ink">{ctryGroup.country}</h3>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {ctryGroup.competitions.map((comp) => (
                          <Link
                            key={comp.id}
                            href={`/competitions/${encodeURIComponent(comp.id)}`}
                            prefetch={false}
                            className="group flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-background/70 px-3.5 py-3 transition-colors hover:border-ink/25 hover:bg-secondary/60"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-ink">{comp.shortName}</p>
                              <p className="truncate font-mono text-[10px] text-muted-foreground">
                                {comp.category}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <CoverageBadge coverage={comp.coverage} />
                              <ChevronRight
                                aria-hidden="true"
                                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                              />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )
      ) : (
        /* FIXTURE EXPLORER VIEW */
        <section className="space-y-4">
          {fixturesUpdatedAt ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              <span>
                Feed: <strong className="text-ink">{fixturesFreshness ?? 'live'}</strong>
              </span>
              <span>
                Updated {new Date(fixturesUpdatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ) : null}

          {fixturesNotice ? (
            <div className="rounded-2xl border border-ink/12 bg-secondary/50 px-4 py-2.5 text-xs text-ink">
              {fixturesNotice}
            </div>
          ) : null}

          {fixturesLoading ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-ink/10 bg-card p-10 text-center paper-shadow">
              <Loader2 aria-hidden="true" className="size-6 animate-spin text-moss" />
              <p className="mt-3 text-sm font-bold text-ink">Loading verified {tab} fixtures…</p>
            </div>
          ) : fixturesError ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-destructive/25 bg-destructive/10 p-8 text-center">
              <AlertCircle aria-hidden="true" className="size-6 text-destructive" />
              <p className="mt-2 text-sm font-bold text-ink">{fixturesError}</p>
            </div>
          ) : matchdays.length === 0 ? (
            <div className="rounded-3xl border border-ink/10 bg-card p-8 text-center paper-shadow">
              <CalendarDays aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
              <h2 className="mt-3 font-display text-xl font-extrabold text-ink">
                No {tab} fixtures found
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Switch tabs or browse an individual competition in the Directory.
              </p>
            </div>
          ) : (
            matchdays.map((md) => (
              <div
                key={md.key}
                className="rounded-3xl border border-ink/10 bg-card p-4 paper-shadow sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-extrabold tracking-[-0.02em] text-ink">
                    {md.label}
                  </h2>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                    {md.fixtures.length} {md.fixtures.length === 1 ? 'match' : 'matches'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
                  {md.fixtures.map((fx) => (
                    <WorldFixtureRow key={fx.id} fixture={fx} />
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  )
}
