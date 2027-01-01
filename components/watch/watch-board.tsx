'use client'

import { useMemo, useState } from 'react'
import { ArrowUpRight, ExternalLink, Play, Search, ShieldCheck, Tv } from 'lucide-react'
import { BrandFeatureBadge } from '@/components/immersive/brand-badge'
import { DynamicCarousel } from '@/components/immersive/dynamic-carousel'
import { TiltCard } from '@/components/immersive/tilt-card'
import { formatRelativeTime } from '@/lib/format'
import { useAppSettings } from '@/lib/settings'
import type { OfficialBroadcaster, OfficialVideoItem } from '@/lib/watch/provider'
import { cn } from '@/lib/utils'

function VideoFacade({ video }: { video: OfficialVideoItem }) {
  const { settings } = useAppSettings()
  const [playing, setPlaying] = useState(false)
  const validId = /^[A-Za-z0-9_-]{11}$/.test(video.videoId)

  if (playing && validId) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-ink">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          className="h-full w-full border-0"
        />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play ${video.title}`}
      className="group relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-ink text-paper"
    >
      {!settings.lowDataMode && validId ? (
        <img
          src={`https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/35 to-ink/20" />
      <span className="relative z-10 grid size-12 place-items-center rounded-full bg-lime text-ink shadow-lg transition-transform group-hover:scale-110">
        <Play aria-hidden="true" className="ml-0.5 size-5 fill-ink" />
      </span>
      <span className="relative z-10 mt-2 rounded-full bg-ink/80 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-lime">
        {settings.lowDataMode ? 'Low-data mode · tap to load' : 'Official YouTube · tap to play'}
      </span>
    </button>
  )
}

export function WatchBoard({
  videos,
  broadcasters,
  dataMode,
}: {
  videos: OfficialVideoItem[]
  broadcasters: OfficialBroadcaster[]
  dataMode: 'live' | 'cached' | 'unavailable'
}) {
  const [selectedChannel, setSelectedChannel] = useState('all')
  const [selectedKind, setSelectedKind] = useState<'all' | 'highlight' | 'replay' | 'feature'>('all')
  const [query, setQuery] = useState('')

  const channels = useMemo(
    () => [...new Set(videos.map((v) => v.channelName))],
    [videos],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return videos.filter((v) => {
      if (selectedChannel !== 'all' && v.channelName !== selectedChannel) return false
      if (selectedKind !== 'all' && v.kind !== selectedKind) return false
      if (q && !`${v.title} ${v.channelName} ${v.competitionTag}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [videos, selectedChannel, selectedKind, query])

  const carouselSlides = useMemo(
    () =>
      broadcasters.slice(0, 6).map((b) => ({
        id: b.id,
        content: (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-paper/15 bg-paper/[0.06] p-4 sm:p-5">
            <div className="min-w-0 flex-1">
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-lime">
                {b.accessType} · {b.geoAvailability}
              </span>
              <h3 className="mt-1 font-display text-xl font-extrabold text-paper">
                {b.name}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-paper/75">{b.notes}</p>
            </div>
            <a
              href={b.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-lime px-4 text-xs font-extrabold text-ink"
            >
              Open official site
              <ExternalLink aria-hidden="true" className="size-3.5" />
            </a>
          </div>
        ),
      })),
    [broadcasters],
  )

  return (
    <div className="page-enter space-y-5">
      <section className="glass-panel-dark overflow-hidden rounded-[28px] p-5 text-paper sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BrandFeatureBadge feature="watch" tone="lime" />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/65">
            Official broadcasters only · {dataMode}
          </span>
        </div>
        <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-extrabold leading-[0.95] tracking-[-0.05em]">
          Authorised highlights &amp; streams.
        </h1>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-paper/75 sm:text-sm">
          Legitimate highlights from official competition and broadcaster channels, plus direct links to FIFA+, UEFA.tv, SABC+, CAF and SuperSport. No unauthorised streams, DRM bypasses or invented live broadcasts.
        </p>
      </section>

      <DynamicCarousel
        slides={carouselSlides}
        ariaLabel="Authorised football broadcasters"
        eyebrow="Verified Platforms"
        title="Official broadcast hubs"
        tone="dark"
      />

      {/* Explicit live broadcast honesty banner */}
      <div className="glass-panel flex flex-wrap items-center gap-2.5 rounded-2xl px-4 py-3 text-xs text-muted-foreground">
        <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-moss" />
        <span>
          <strong className="text-ink">Live stream verification:</strong> We never claim a free live match broadcast is available unless verified by the rights-holder. Live matches require opening your regional authorised broadcaster below.
        </span>
      </div>

      {/* Filters */}
      <section className="glass-panel space-y-3 rounded-3xl p-4 sm:p-5">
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
              placeholder="Search official highlights, clubs or competitions…"
              className="h-9 w-full rounded-xl border border-ink/15 bg-card/80 pl-9 pr-3 text-xs text-ink placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <select
            aria-label="Filter by channel"
            value={selectedChannel}
            onChange={(e) => setSelectedChannel(e.target.value)}
            className="h-9 rounded-xl border border-ink/15 bg-card px-3 text-xs font-semibold text-ink"
          >
            <option value="all">All verified channels</option>
            {channels.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {([
            ['all', 'All videos'],
            ['highlight', 'Highlights'],
            ['replay', 'Replays'],
            ['feature', 'Features'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={selectedKind === key}
              onClick={() => setSelectedKind(key)}
              className={cn(
                'h-8 shrink-0 rounded-full border px-3.5 text-xs font-bold transition-colors',
                selectedKind === key
                  ? 'border-ink bg-ink text-lime'
                  : 'border-ink/12 bg-card text-ink/80 hover:bg-secondary',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Video Grid */}
      {filtered.length > 0 ? (
        <div className="perspective-stage grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((video) => (
            <TiltCard key={video.id} maxTilt={2.5} className="glass-panel flex flex-col overflow-hidden rounded-3xl p-3">
              <VideoFacade video={video} />
              <div className="flex flex-1 flex-col justify-between p-2 pt-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
                    <span className="rounded-full bg-ink px-2 py-0.5 text-lime">
                      {video.channelName}
                    </span>
                    <span className="rounded-full border border-ink/15 px-2 py-0.5 text-ink">
                      {video.kind}
                    </span>
                    <span>{video.publishedAt ? formatRelativeTime(video.publishedAt) : 'Date unlisted'}</span>
                  </div>
                  <h3 className="mt-2 line-clamp-2 font-display text-sm font-bold leading-snug text-ink">
                    {video.title}
                  </h3>
                  <p className="mt-1 text-[11px] text-muted-foreground">{video.geoNote}</p>
                </div>
                <a
                  href={video.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-moss hover:text-ink"
                >
                  Open on YouTube
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </a>
              </div>
            </TiltCard>
          ))}
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <Tv aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-bold text-ink">
            No matching authorised videos available right now.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Clear your filters or check the official broadcaster directory below.
          </p>
        </div>
      )}

      {/* Official Broadcaster Directory */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Rights-holder directory
        </p>
        <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
          Where to watch legally
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {broadcasters.map((b) => (
            <div key={b.id} className="flex flex-col justify-between rounded-2xl border border-ink/10 bg-card/80 p-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold text-ink">{b.name}</h3>
                  <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-ink">
                    {b.embedSupported ? 'Embed verified' : 'Link-out only'}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[10px] text-moss">
                  {b.accessType} · {b.geoAvailability}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{b.notes}</p>
              </div>
              <a
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-lime"
              >
                Visit {b.name}
                <ExternalLink aria-hidden="true" className="size-3" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
