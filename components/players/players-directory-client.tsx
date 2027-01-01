'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowRight, ChevronDown, GitCompareArrows, Search, ShieldCheck } from 'lucide-react'
import { DynamicCarousel } from '@/components/immersive/dynamic-carousel'
import { TeamLogo } from '@/components/team-logo'
import { formatImageSourceLabel } from '@/lib/players/identity'
import type {
  ImageProviderStatus,
  PlayerCoverageStats,
  PlayerSummary,
} from '@/lib/players/types'
import { cn } from '@/lib/utils'
import { PlayerAvatar } from './player-avatar'

type RegionFilter = 'all' | 'international' | 'south-africa'
type PositionFilter = 'ALL' | 'GK' | 'DEF' | 'MID' | 'FWD'

export function PlayersDirectoryClient({
  players,
  coverage,
  providers,
}: {
  players: PlayerSummary[]
  coverage: PlayerCoverageStats
  providers: ImageProviderStatus[]
}) {
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState<RegionFilter>('all')
  const [position, setPosition] = useState<PositionFilter>('ALL')
  const [photosOnly, setPhotosOnly] = useState(false)
  const [showSources, setShowSources] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return players.filter((p) => {
      if (region !== 'all' && p.region !== region) return false
      if (position !== 'ALL' && p.group !== position) return false
      if (photosOnly && !(p.image.verified && p.image.url)) return false
      if (q) {
        const hay = `${p.name} ${p.clubName} ${p.leagueName} ${p.nationality} ${p.positionName}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [players, query, region, position, photosOnly])

  const featuredSlides = useMemo(() => {
    const withPhotos = players.filter((p) => p.image.verified && p.image.url)
    const pool = withPhotos.length >= 4 ? withPhotos : players
    return pool.slice(0, 8).map((p) => ({
      id: `feat-${p.id}`,
      content: (
        <Link
          href={`/players/${p.id}`}
          prefetch={false}
          className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-paper/12 bg-paper/[0.05] p-4 transition-colors hover:border-lime/45 hover:bg-paper/[0.09]"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <PlayerAvatar name={p.name} image={p.image} size="lg" shape="rounded" />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-lime">
                {p.region === 'south-africa' ? 'Betway Premiership' : p.leagueName} · #{p.jersey || '—'}
              </p>
              <p className="mt-0.5 truncate font-display text-lg font-extrabold text-paper">
                {p.name}
              </p>
              <p className="truncate text-xs text-paper/65">
                {p.clubName} · {p.positionName} · {p.nationality}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-lime px-3.5 py-2 text-xs font-extrabold text-ink">
            Profile
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </span>
        </Link>
      ),
    }))
  }, [players])

  return (
    <div className="space-y-5">
      {/* Hero + coverage metrics */}
      <section className="glass-lime-halo rounded-[28px] p-5 text-paper sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              ParliaBet Player Intelligence
            </p>
            <h1 className="mt-1.5 text-balance font-display text-3xl font-extrabold leading-[0.98] tracking-[-0.04em] sm:text-4xl">
              Verified players &amp; real imagery.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/70">
              Browse international stars and South African Premiership standouts
              matched across TheSportsDB, Wikimedia Commons, and ESPN rosters.
              Unavailable fields are labelled honestly rather than invented.
            </p>
          </div>
          <Link
            href="/players/compare"
            prefetch={false}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-lime px-4 text-xs font-extrabold text-ink transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <GitCompareArrows aria-hidden="true" className="size-4" />
            Compare players
          </Link>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-paper/10 bg-paper/[0.04] px-4 py-3">
            <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/55">
              Verified photos
            </dt>
            <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-lime">
              {coverage.withVerifiedPhoto}/{coverage.total}
            </dd>
          </div>
          <div className="rounded-2xl border border-paper/10 bg-paper/[0.04] px-4 py-3">
            <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/55">
              Photo coverage
            </dt>
            <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-paper">
              {coverage.coveragePct}%
            </dd>
          </div>
          <div className="rounded-2xl border border-paper/10 bg-paper/[0.04] px-4 py-3">
            <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/55">
              International
            </dt>
            <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-paper">
              {coverage.internationalWithPhoto}/{coverage.internationalTotal}
            </dd>
          </div>
          <div className="rounded-2xl border border-paper/10 bg-paper/[0.04] px-4 py-3">
            <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/55">
              SA Premiership
            </dt>
            <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-paper">
              {coverage.southAfricaWithPhoto}/{coverage.southAfricaTotal}
            </dd>
          </div>
        </dl>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowSources((v) => !v)}
            aria-expanded={showSources}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-paper/75 hover:text-lime"
          >
            <ShieldCheck aria-hidden="true" className="size-3.5 text-lime" />
            Image source status &amp; licensing
            <ChevronDown
              aria-hidden="true"
              className={cn('size-3.5 transition-transform', showSources ? 'rotate-180' : '')}
            />
          </button>

          {showSources ? (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {providers.map((src) => (
                <div
                  key={src.id}
                  className="rounded-2xl border border-paper/10 bg-black/25 p-3 text-xs"
                >
                  <p className="font-bold text-paper">{src.name}</p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-lime">
                    {src.status === 'active' ? 'Working · Zero key' : 'Data only · Zero key'}
                  </p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-paper/65">{src.notes}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {/* Featured Players Carousel */}
      <DynamicCarousel
        slides={featuredSlides}
        ariaLabel="Featured football players"
        eyebrow="Player Spotlight"
        title="Featured players"
        emptyMessage="No featured players available right now."
        tone="dark"
        intervalMs={5200}
      />

      {/* Search & Filters */}
      <section className="glass-obsidian-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-paper/45"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search player, club, league or country..."
              className="h-10 w-full rounded-xl border border-paper/15 bg-black/30 pl-9 pr-3 text-sm text-paper placeholder:text-paper/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            />
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                ['all', 'All regions'],
                ['international', 'International'],
                ['south-africa', 'SA Premiership'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRegion(key)}
                className={cn(
                  'h-9 shrink-0 rounded-xl px-3 text-xs font-bold whitespace-nowrap transition-colors',
                  region === key
                    ? 'bg-lime text-ink'
                    : 'border border-paper/12 bg-paper/[0.05] text-paper/75 hover:text-paper',
                )}
              >
                {label}
              </button>
            ))}

            <span aria-hidden="true" className="mx-1 h-5 w-px bg-paper/15" />

            {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPosition(pos)}
                className={cn(
                  'h-9 shrink-0 rounded-xl px-3 text-xs font-bold whitespace-nowrap transition-colors',
                  position === pos
                    ? 'bg-paper text-ink'
                    : 'border border-paper/12 bg-paper/[0.05] text-paper/75 hover:text-paper',
                )}
              >
                {pos}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPhotosOnly((v) => !v)}
              aria-pressed={photosOnly}
              className={cn(
                'h-9 shrink-0 rounded-xl px-3 text-xs font-bold whitespace-nowrap transition-colors',
                photosOnly
                  ? 'border border-lime/60 bg-lime/20 text-lime'
                  : 'border border-paper/12 bg-paper/[0.05] text-paper/75 hover:text-paper',
              )}
            >
              Verified photo only
            </button>
          </div>
        </div>

        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/55">
          Showing {filtered.length} of {players.length} players
        </p>

        {filtered.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-paper/10 bg-black/25 p-8 text-center text-sm text-paper/65">
            No players matched your current filters. Clear the search or switch regions to see more profiles.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((player) => (
              <Link
                key={player.id}
                href={`/players/${player.id}`}
                prefetch={false}
                className="group flex flex-col rounded-2xl border border-paper/10 bg-paper/[0.04] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-lime/45 hover:bg-paper/[0.08]"
              >
                <div className="flex items-start justify-between gap-3">
                  <PlayerAvatar name={player.name} image={player.image} size="lg" shape="rounded" />
                  <span className="font-mono text-xs font-medium tabular-nums text-paper/60">
                    #{player.jersey || '—'} · {player.positionCode || player.group}
                  </span>
                </div>

                <h2 className="mt-3 truncate font-display text-base font-extrabold text-paper group-hover:text-lime">
                  {player.name}
                </h2>

                <div className="mt-1 flex items-center gap-1.5 text-xs text-paper/65">
                  {player.clubLogo ? (
                    <TeamLogo src={player.clubLogo} name={player.clubName} size="sm" className="size-4" />
                  ) : null}
                  <span className="truncate">{player.clubName}</span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-paper/55">
                  <span>{player.nationality || 'Nationality unavailable'}</span>
                  {player.age ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Age {player.age}</span>
                    </>
                  ) : null}
                  {player.heightCm ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{player.heightCm} cm</span>
                    </>
                  ) : null}
                </div>

                <p className="mt-auto pt-3 font-mono text-[9.5px] text-paper/50 truncate">
                  {formatImageSourceLabel(player.image)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
