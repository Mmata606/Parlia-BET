'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  Loader2,
  Newspaper,
  Search,
  Shield,
  Trophy,
  UserRound,
  X,
} from 'lucide-react'
import { LazyPlayerAvatar } from '@/components/players/lazy-player-avatar'
import { TeamLogo } from '@/components/team-logo'

type SearchResults = {
  query: string
  matches: Array<{
    id: string
    homeName: string
    homeLogo: string
    awayName: string
    awayLogo: string
    homeScore: number | null
    awayScore: number | null
    status: 'pre' | 'in' | 'post'
    statusDetail: string
    date: string
    leagueSlug: string
    leagueShortName: string
  }>
  players: Array<{
    id: string
    name: string
    clubName: string
    leagueName: string
    positionCode: string
    jersey: string
    nationality: string
    region: 'international' | 'south-africa'
  }>
  clubs: Array<{
    id: string
    name: string
    logo: string
    leagueSlug: string
    leagueShortName: string
    rank: number
    points: number
  }>
  competitions: Array<{
    id: string
    name: string
    shortName: string
    country: string
    continent: string
    coverage: string
  }>
  news: Array<{
    id: string
    title: string
    source: string
    url: string
    timeLabel: string
    tag: string
  }>
}

const SUGGESTIONS = ['Arsenal', 'Sundowns', 'Barcelona', 'Haaland', 'Pirates', 'Champions League', 'Saka', 'La Liga']

export function GlobalSearchClient({ initialQuery }: { initialQuery: string }) {
  const router = useRouter()
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults(null)
      setError(null)
      setLoading(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error('Search request failed')
        const data = (await res.json()) as SearchResults
        setResults(data)
        const nextUrl = `/search?q=${encodeURIComponent(trimmed)}`
        window.history.replaceState(null, '', nextUrl)
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError('Could not load search results right now. Please try again.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }, 250)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query])

  const totalCount = results
    ? results.matches.length +
      results.players.length +
      results.clubs.length +
      results.competitions.length +
      results.news.length
    : 0

  return (
    <div className="space-y-5">
      <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
        <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
          <Search aria-hidden="true" className="size-3.5" />
          Global Football Search
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Search matches, players, clubs & news
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-paper/65">
          Instant search across live fixtures, active clubs, verified player profiles, worldwide competitions, and the latest headlines.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            const trimmed = query.trim()
            if (trimmed) {
              router.replace(`/search?q=${encodeURIComponent(trimmed)}`)
            }
          }}
          className="relative mt-5"
        >
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-paper/45"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try Arsenal, Sundowns, Haaland, La Liga, or transfer news..."
            aria-label="Search football matches, players, clubs, competitions, and news"
            autoFocus
            className="w-full rounded-2xl border border-paper/15 bg-black/35 py-3.5 pl-11 pr-11 text-sm text-paper placeholder:text-paper/40 focus:border-lime/60 focus:outline-none focus:ring-2 focus:ring-lime/25"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setResults(null)
                window.history.replaceState(null, '', '/search')
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-paper/50 transition-colors hover:bg-paper/10 hover:text-paper"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/45">Quick:</span>
          {SUGGESTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setQuery(item)}
              className="rounded-lg border border-paper/12 bg-paper/5 px-2.5 py-1 text-xs font-medium text-paper/75 transition-colors hover:border-lime/45 hover:text-lime"
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {loading && (
        <div className="glass-obsidian-card flex items-center gap-3 rounded-2xl p-5 text-sm text-paper/70">
          <Loader2 aria-hidden="true" className="size-4 animate-spin text-lime" />
          Searching live football data...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-400/35 bg-red-950/35 p-4 text-sm text-red-100">
          {error}
        </div>
      )}

      {!loading && results && totalCount === 0 && (
        <div className="glass-obsidian-card rounded-2xl p-8 text-center">
          <p className="font-display text-lg font-bold text-paper">No results for &ldquo;{results.query}&rdquo;</p>
          <p className="mt-1 text-sm text-paper/55">
            Try a club name, player surname, league, or shorter keyword.
          </p>
        </div>
      )}

      {!loading && results && totalCount > 0 && (
        <div className="space-y-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-paper/55">
            {totalCount} result{totalCount === 1 ? '' : 's'} for &ldquo;{results.query}&rdquo;
          </p>

          {results.matches.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                Fixtures ({results.matches.length})
              </h2>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {results.matches.map((fx) => (
                  <Link
                    key={fx.id}
                    href={`/match/${fx.id}`}
                    prefetch={false}
                    className="glass-obsidian-card group flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-colors hover:border-lime/45"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-paper/50">
                        {fx.leagueShortName} · {fx.status === 'in' ? 'LIVE' : fx.statusDetail}
                      </p>
                      <div className="flex items-center gap-2">
                        <TeamLogo src={fx.homeLogo} name={fx.homeName} size="sm" />
                        <span className="truncate text-sm font-semibold text-paper">{fx.homeName}</span>
                        {fx.homeScore !== null && (
                          <span className="ml-auto font-mono text-sm font-bold text-lime">{fx.homeScore}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <TeamLogo src={fx.awayLogo} name={fx.awayName} size="sm" />
                        <span className="truncate text-sm font-semibold text-paper">{fx.awayName}</span>
                        {fx.awayScore !== null && (
                          <span className="ml-auto font-mono text-sm font-bold text-lime">{fx.awayScore}</span>
                        )}
                      </div>
                    </div>
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-paper/35 group-hover:text-lime" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.players.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
                <UserRound aria-hidden="true" className="size-3.5" />
                Players ({results.players.length})
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {results.players.map((player) => (
                  <Link
                    key={player.id}
                    href={`/players/${player.id}`}
                    prefetch={false}
                    className="glass-obsidian-card group flex items-center gap-3 rounded-2xl p-3.5 transition-colors hover:border-lime/45"
                  >
                    <LazyPlayerAvatar name={player.name} club={player.clubName} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-extrabold text-paper group-hover:text-lime">
                        {player.name}
                      </p>
                      <p className="truncate text-[11px] text-paper/55">
                        #{player.jersey} · {player.positionCode} · {player.clubName}
                      </p>
                      <p className="truncate font-mono text-[10px] text-paper/40">{player.nationality}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.clubs.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
                <Shield aria-hidden="true" className="size-3.5" />
                Clubs ({results.clubs.length})
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {results.clubs.map((club) => (
                  <Link
                    key={`${club.leagueSlug}:${club.id}`}
                    href={`/team/${club.leagueSlug}/${club.id}`}
                    prefetch={false}
                    className="glass-obsidian-card group flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-colors hover:border-lime/45"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <TeamLogo src={club.logo} name={club.name} size="md" />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-extrabold text-paper group-hover:text-lime">
                          {club.name}
                        </p>
                        <p className="truncate text-[11px] text-paper/55">
                          {club.leagueShortName} · #{club.rank} · {club.points} pts
                        </p>
                      </div>
                    </div>
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-paper/35 group-hover:text-lime" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.competitions.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
                <Trophy aria-hidden="true" className="size-3.5" />
                Competitions ({results.competitions.length})
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {results.competitions.map((comp) => (
                  <Link
                    key={comp.id}
                    href={`/competitions/${comp.id}`}
                    prefetch={false}
                    className="glass-obsidian-card group flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-colors hover:border-lime/45"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-extrabold text-paper group-hover:text-lime">
                        {comp.name}
                      </p>
                      <p className="truncate text-[11px] text-paper/55">
                        {comp.country} · {comp.continent}
                      </p>
                    </div>
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-paper/35 group-hover:text-lime" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.news.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
                <Newspaper aria-hidden="true" className="size-3.5" />
                Headlines ({results.news.length})
              </h2>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {results.news.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-obsidian-card group flex items-start justify-between gap-3 rounded-2xl p-3.5 transition-colors hover:border-lime/45"
                  >
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-semibold text-paper group-hover:text-lime">
                        {item.title}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-paper/50">
                        {item.source} · {item.timeLabel} · {item.tag}
                      </p>
                    </div>
                    <ExternalLink aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-paper/35 group-hover:text-lime" />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
