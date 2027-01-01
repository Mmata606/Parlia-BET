'use client'

import { useEffect, useMemo, useState } from 'react'
import { Bookmark, Heart, RefreshCw, Search, X } from 'lucide-react'
import { formatUpdatedAt } from '@/lib/format'
import { NEWS_CATEGORY_LABELS, PNI_CATEGORIES, type NewsCategory, type PniArticle } from '@/lib/pni/types'
import { cn } from '@/lib/utils'
import { BreakingWireCarousel } from '../immersive/page-carousels'
import { PniArticleCard } from './article-card'
import { WireSubnav } from './wire-subnav'

const SAVED_STORAGE_KEY = 'parliabet:pni:saved'
const FOLLOWED_TEAMS_KEY = 'parliabet:pni:followed-teams'

const POPULAR_TEAMS = [
  'Arsenal',
  'Chelsea',
  'Liverpool',
  'Manchester City',
  'Manchester United',
  'Real Madrid',
  'Barcelona',
  'Kaizer Chiefs',
  'Mamelodi Sundowns',
  'Orlando Pirates',
  'Bafana Bafana',
]

export type WireViewMode =
  | 'all'
  | 'breaking'
  | 'international'
  | 'south-africa'
  | 'transfers'
  | 'squad-watch'
  | 'saved'

export function WireExperience({
  articles,
  generatedAt,
  dataMode,
  staleNote,
  viewMode = 'all',
  title,
  eyebrow,
  description,
}: {
  articles: PniArticle[]
  generatedAt: string
  dataMode: 'live' | 'cached' | 'stale' | 'unavailable'
  staleNote: string | null
  viewMode?: WireViewMode
  title: string
  eyebrow: string
  description: string
}) {
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedCompetition, setSelectedCompetition] = useState<string>('all')
  const [selectedPublisher, setSelectedPublisher] = useState<string>('all')
  const [selectedTeam, setSelectedTeam] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'relevance' | 'latest' | 'trending'>('relevance')
  const [savedArticles, setSavedArticles] = useState<PniArticle[]>([])
  const [followedTeams, setFollowedTeams] = useState<string[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(SAVED_STORAGE_KEY)
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as PniArticle[]
        if (Array.isArray(parsed)) setSavedArticles(parsed)
      }
      const teamsRaw = localStorage.getItem(FOLLOWED_TEAMS_KEY)
      if (teamsRaw) {
        const parsed = JSON.parse(teamsRaw) as string[]
        if (Array.isArray(parsed)) setFollowedTeams(parsed)
      }
    } catch {
      // Ignore storage access errors
    }
    setHydrated(true)
  }, [])

  const savedIds = useMemo(() => new Set(savedArticles.map((a) => a.id)), [savedArticles])

  const handleToggleSave = (article: PniArticle) => {
    setSavedArticles((prev) => {
      const exists = prev.some((a) => a.id === article.id)
      const next = exists ? prev.filter((a) => a.id !== article.id) : [article, ...prev].slice(0, 60)
      try {
        localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore quota errors
      }
      return next
    })
  }

  const handleToggleFollowTeam = (team: string) => {
    setFollowedTeams((prev) => {
      const exists = prev.includes(team)
      const next = exists ? prev.filter((t) => t !== team) : [...prev, team]
      try {
        localStorage.setItem(FOLLOWED_TEAMS_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  const baseArticles = useMemo(() => {
    if (viewMode === 'saved') {
      const followedFeed =
        followedTeams.length > 0
          ? articles.filter((art) =>
              art.teams.some((t) =>
                followedTeams.some((ft) => ft.toLowerCase() === t.name.toLowerCase()),
              ),
            )
          : []
      const map = new Map<string, PniArticle>()
      for (const a of [...savedArticles, ...followedFeed]) {
        if (!map.has(a.id)) map.set(a.id, a)
      }
      return [...map.values()]
    }

    return articles.filter((art) => {
      if (viewMode === 'breaking') return art.breaking || art.category === 'breaking' || art.trending
      if (viewMode === 'international') return art.region === 'international'
      if (viewMode === 'south-africa') return art.region === 'south-africa' || art.region === 'africa'
      if (viewMode === 'transfers') {
        return (
          art.category === 'transfers' ||
          art.category === 'transfer-rumours' ||
          art.category === 'confirmed-signings'
        )
      }
      if (viewMode === 'squad-watch') {
        return (
          art.category === 'injuries' ||
          art.category === 'suspensions' ||
          art.category === 'lineups' ||
          art.category === 'managerial-changes'
        )
      }
      return true
    })
  }, [articles, savedArticles, followedTeams, viewMode])

  const competitionOptions = useMemo(() => {
    const counts = new Map<string, { id: string; name: string; count: number }>()
    for (const art of baseArticles) {
      for (const c of art.competitions) {
        const cur = counts.get(c.id) ?? { id: c.id, name: c.name, count: 0 }
        cur.count += 1
        counts.set(c.id, cur)
      }
    }
    return [...counts.values()].sort((a, b) => b.count - a.count)
  }, [baseArticles])

  const publisherOptions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const art of baseArticles) {
      counts.set(art.publisher, (counts.get(art.publisher) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24)
  }, [baseArticles])

  const teamOptions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const art of baseArticles) {
      for (const t of art.teams) {
        counts.set(t.name, (counts.get(t.name) ?? 0) + 1)
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24)
  }, [baseArticles])

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const art of baseArticles) {
      counts.set(art.category, (counts.get(art.category) ?? 0) + 1)
    }
    return counts
  }, [baseArticles])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = baseArticles.filter((art) => {
      if (selectedCategory !== 'all' && art.category !== selectedCategory) return false
      if (
        selectedCompetition !== 'all' &&
        !art.competitions.some((c) => c.id === selectedCompetition)
      ) {
        return false
      }
      if (selectedPublisher !== 'all' && art.publisher !== selectedPublisher) return false
      if (
        selectedTeam !== 'all' &&
        !art.teams.some((t) => t.name.toLowerCase() === selectedTeam.toLowerCase())
      ) {
        return false
      }
      if (q) {
        const hay = [
          art.title,
          art.publisher,
          art.excerpt ?? '',
          art.categoryLabel,
          ...art.teams.map((t) => t.name),
          ...art.players.map((p) => p.name),
          ...art.competitions.map((c) => c.name),
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    if (sortBy === 'latest') {
      return [...list].sort((a, b) => {
        const aMs = a.publishedAt ? Date.parse(a.publishedAt) : 0
        const bMs = b.publishedAt ? Date.parse(b.publishedAt) : 0
        return bMs - aMs
      })
    }
    if (sortBy === 'trending') {
      return [...list].sort(
        (a, b) =>
          b.independentSourceCount - a.independentSourceCount ||
          b.relevanceScore - a.relevanceScore,
      )
    }
    return [...list].sort((a, b) => b.relevanceScore - a.relevanceScore)
  }, [
    baseArticles,
    selectedCategory,
    selectedCompetition,
    selectedPublisher,
    selectedTeam,
    query,
    sortBy,
  ])

  const hasActiveFilters =
    query.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedCompetition !== 'all' ||
    selectedPublisher !== 'all' ||
    selectedTeam !== 'all'

  return (
    <div className="space-y-4">
      {/* Compact dark-green glass header */}
      <section className="glass-panel-dark overflow-hidden rounded-3xl p-5 text-paper sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
            {eyebrow}
          </p>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-paper/65">
            <RefreshCw aria-hidden="true" className="size-3 text-lime" />
            {dataMode === 'live'
              ? `Updated ${formatUpdatedAt(generatedAt)} SAST`
              : dataMode === 'cached'
                ? `Cached · ${formatUpdatedAt(generatedAt)} SAST`
                : dataMode === 'stale'
                  ? `Delayed · last copy ${formatUpdatedAt(generatedAt)} SAST`
                  : 'Feeds unavailable'}
          </span>
        </div>
        <h1 className="mt-2.5 max-w-3xl text-balance font-display text-[clamp(1.85rem,4.2vw,3.1rem)] font-extrabold leading-[0.96] tracking-[-0.05em]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-pretty text-xs leading-relaxed text-paper/75 sm:text-sm">
          {description}
        </p>
        <div className="mt-4">
          <WireSubnav />
        </div>
      </section>

      {staleNote ? (
        <div
          role="status"
          className="rounded-2xl border border-amber/50 bg-amber/15 px-4 py-2.5 text-xs font-medium text-ink"
        >
          {staleNote}
        </div>
      ) : null}

      {viewMode !== 'saved' ? <BreakingWireCarousel articles={baseArticles} /> : null}

      {/* Followed teams manager on Saved view */}
      {viewMode === 'saved' && hydrated ? (
        <section className="rounded-2xl border border-ink/10 bg-card p-4 paper-shadow sm:p-5">
          <div className="flex items-center gap-2">
            <Heart aria-hidden="true" className="size-4 text-moss" />
            <h2 className="font-display text-base font-extrabold text-ink">
              Followed teams
            </h2>
            <span className="font-mono text-[10px] text-muted-foreground">
              Stored in your browser
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {POPULAR_TEAMS.map((team) => {
              const active = followedTeams.includes(team)
              return (
                <button
                  key={team}
                  type="button"
                  onClick={() => handleToggleFollowTeam(team)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                    active
                      ? 'border-ink bg-ink text-lime'
                      : 'border-ink/15 bg-secondary/40 text-ink/80 hover:bg-secondary',
                  )}
                >
                  {active ? `Following · ${team}` : `+ ${team}`}
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Bookmark aria-hidden="true" className="size-3.5 text-ink" />
            <span>
              <strong className="text-ink">{savedArticles.length}</strong> saved articles ·{' '}
              <strong className="text-ink">{followedTeams.length}</strong> followed teams
            </span>
          </div>
        </section>
      ) : null}

      {/* Filter & search bar */}
      <section className="overflow-hidden rounded-3xl border border-ink/10 bg-card paper-shadow">
        <div className="space-y-3 border-b border-ink/10 p-3.5 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search headlines, clubs, players, publishers…"
                aria-label="Search headlines"
                className="h-9 w-full rounded-xl border border-ink/15 bg-secondary/40 pl-9 pr-3 text-xs text-ink placeholder:text-muted-foreground focus:border-ink focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by competition"
                value={selectedCompetition}
                onChange={(e) => setSelectedCompetition(e.target.value)}
                className="h-9 rounded-xl border border-ink/15 bg-card px-2.5 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">All competitions</option>
                {competitionOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by team"
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                className="h-9 rounded-xl border border-ink/15 bg-card px-2.5 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">All teams</option>
                {teamOptions.map(([team, count]) => (
                  <option key={team} value={team}>
                    {team} ({count})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by publisher"
                value={selectedPublisher}
                onChange={(e) => setSelectedPublisher(e.target.value)}
                className="h-9 rounded-xl border border-ink/15 bg-card px-2.5 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">All publishers</option>
                {publisherOptions.map(([pub, count]) => (
                  <option key={pub} value={pub}>
                    {pub} ({count})
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort headlines"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'relevance' | 'latest' | 'trending')}
                className="h-9 rounded-xl border border-ink/15 bg-ink px-2.5 text-xs font-bold text-lime focus:outline-none focus:ring-2 focus:ring-lime"
              >
                <option value="relevance">Top relevance</option>
                <option value="latest">Latest first</option>
                <option value="trending">Most corroborated</option>
              </select>
            </div>
          </div>

          {/* Horizontal scrollable category chips */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              aria-pressed={selectedCategory === 'all'}
              className={cn(
                'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[11px] font-bold transition-colors',
                selectedCategory === 'all'
                  ? 'border-ink bg-ink text-lime'
                  : 'border-ink/12 bg-card text-ink/80 hover:bg-secondary',
              )}
            >
              All <span className="font-mono text-[10px] opacity-75">{baseArticles.length}</span>
            </button>
            {PNI_CATEGORIES.map((cat: NewsCategory) => {
              const count = categoryCounts.get(cat) ?? 0
              if (count === 0) return null
              const active = selectedCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[11px] font-bold transition-colors',
                    active
                      ? 'border-ink bg-ink text-lime'
                      : 'border-ink/12 bg-card text-ink/80 hover:bg-secondary',
                  )}
                >
                  {NEWS_CATEGORY_LABELS[cat]}
                  <span className="font-mono text-[10px] opacity-75">{count}</span>
                </button>
              )
            })}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setSelectedCategory('all')
                  setSelectedCompetition('all')
                  setSelectedPublisher('all')
                  setSelectedTeam('all')
                }}
                className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-coral/40 bg-coral/10 px-3 text-[11px] font-bold text-ink"
              >
                <X aria-hidden="true" className="size-3" />
                Clear
              </button>
            ) : null}
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
            Showing {visible.length} of {baseArticles.length} stories · Original publishers linked · Unverified rumours clearly labelled
          </p>
        </div>

        {visible.length > 0 ? (
          <div className="divide-y divide-ink/10">
            {visible.map((article) => (
              <PniArticleCard
                key={article.id}
                article={article}
                saved={savedIds.has(article.id)}
                onToggleSave={handleToggleSave}
                onSelectTeam={(teamName) => setSelectedTeam(teamName)}
              />
            ))}
          </div>
        ) : (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">
              {viewMode === 'saved'
                ? 'No saved articles or followed-team updates yet.'
                : 'No headlines match this filter right now.'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {viewMode === 'saved'
                ? 'Tap the bookmark icon on any story or follow clubs above.'
                : 'Clear a filter or try another section. No fabricated stories are shown.'}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
