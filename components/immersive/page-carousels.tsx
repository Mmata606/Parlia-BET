'use client'

import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { formatKickoff, formatShortDate, pct } from '@/lib/format'
import type { PniArticle } from '@/lib/pni/types'
import type { BoardFixture, EnrichedFixture, LeagueStandings } from '@/lib/types'
import { TeamLogo } from '../team-logo'
import { DynamicCarousel } from './dynamic-carousel'
import { LiveIndicator } from './live-indicator'

export function UpcomingFixturesCarousel({ fixtures }: { fixtures: BoardFixture[] }) {
  const pool = fixtures.filter((f) => f.status !== 'post').slice(0, 6)
  const slides = pool.map((f) => ({
    id: `fix-${f.id}`,
    content: (
      <Link
        href={`/match/${f.id}`}
        prefetch={false}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 px-4 py-3 transition-colors hover:bg-card"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex shrink-0 items-center">
            <TeamLogo src={f.home.logo} name={f.home.name} size="sm" />
            <TeamLogo src={f.away.logo} name={f.away.name} size="sm" className="-ml-1.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-extrabold text-ink">
              {f.home.shortName} v {f.away.shortName}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground">
              {f.leagueShortName} · {f.status === 'in' ? 'In play' : `${formatShortDate(f.dateKey)} ${formatKickoff(f.date)} SAST`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {f.status === 'in' ? <LiveIndicator label={f.progress || 'Live'} /> : null}
          <span className="rounded-lg bg-ink px-2.5 py-1 font-mono text-[11px] font-medium text-lime">
            {f.banker.shortLabel} {pct(f.banker.probability)}
          </span>
        </div>
      </Link>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="Upcoming fixtures"
      eyebrow="Upcoming"
      title="Quick fixture strip"
      emptyMessage="No upcoming fixtures in the active window."
      tone="light"
      intervalMs={4800}
    />
  )
}

export function LeagueLeadersCarousel({ standings }: { standings: LeagueStandings }) {
  const leaders = standings.rows.slice(0, 5)
  const slides = leaders.map((row) => ({
    id: `ldr-${standings.leagueSlug}-${row.teamId}`,
    content: (
      <Link
        href={`/team/${standings.leagueSlug}/${row.teamId}`}
        prefetch={false}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 p-4 transition-colors hover:bg-card"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-ink font-mono text-xs font-bold text-lime">
            #{row.rank}
          </span>
          <TeamLogo src={row.logo} name={row.name} size="md" className="badge-depth" />
          <div className="min-w-0">
            <p className="truncate font-display text-base font-extrabold text-ink">{row.name}</p>
            <p className="font-mono text-[10px] text-muted-foreground">
              {standings.leagueName} · {row.all.wins}W {row.all.draws}D {row.all.losses}L · GD {row.all.gd > 0 ? `+${row.all.gd}` : row.all.gd}
            </p>
          </div>
        </div>
        <span className="rounded-xl bg-lime px-3 py-1.5 font-mono text-xs font-bold text-ink">
          {row.all.points} pts
        </span>
      </Link>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel={`${standings.leagueName} leaders`}
      eyebrow="League Leaders"
      title={`Top ${standings.leagueName} clubs`}
      emptyMessage="Standings leaders unavailable right now."
      tone="light"
      intervalMs={4800}
    />
  )
}

export function BreakingWireCarousel({ articles }: { articles: PniArticle[] }) {
  const pool = articles.filter((a) => a.breaking || a.trending).slice(0, 5)
  const items = pool.length ? pool : articles.slice(0, 4)

  const slides = items.map((art) => ({
    id: `wire-c-${art.id}`,
    content: (
      <a
        href={/^https?:\/\//i.test(art.url) ? art.url : '#'}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-paper/15 bg-paper/[0.06] p-4 transition-colors hover:bg-paper/[0.1]"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.1em]">
            <span className="rounded-full bg-coral px-2 py-0.5 text-paper">
              {art.breaking ? 'Breaking' : art.categoryLabel}
            </span>
            <span className="text-paper/65">
              {art.publisher} · {art.timeLabel}
            </span>
          </div>
          <p className="mt-2 line-clamp-2 font-display text-base font-extrabold leading-snug text-paper group-hover:underline">
            {art.title}
          </p>
        </div>
        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-lime" />
      </a>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="Breaking football headlines"
      eyebrow="ParliaBet Insider Wire"
      title="Breaking & trending"
      emptyMessage="No breaking stories available right now."
      tone="dark"
      intervalMs={5000}
    />
  )
}

export function FeaturedCompetitionsCarousel({
  competitions,
}: {
  competitions: Array<{ slug: string; name: string; country: string; category: string }>
}) {
  const slides = competitions.slice(0, 6).map((c) => ({
    id: `comp-${c.slug}`,
    content: (
      <Link
        href={`/competitions/${c.slug}`}
        prefetch={false}
        className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 p-4 transition-colors hover:bg-card"
      >
        <div className="min-w-0">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-moss">
            {c.country} · {c.category}
          </p>
          <p className="mt-0.5 truncate font-display text-lg font-extrabold text-ink">
            {c.name}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-lime">
          Open
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </span>
      </Link>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="Featured competitions"
      eyebrow="Featured Leagues"
      title="Jump straight to a competition"
      tone="light"
      intervalMs={4800}
    />
  )
}

export function FeaturedPlusOneCarousel({ fixtures }: { fixtures: EnrichedFixture[] }) {
  const slides = fixtures.slice(0, 5).map((f) => ({
    id: `p1-${f.id}`,
    content: (
      <Link
        href={`/match/${f.id}`}
        prefetch={false}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-paper/15 bg-paper/[0.06] p-4 transition-colors hover:bg-paper/[0.11]"
      >
        <div className="min-w-0">
          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-lime">
            {f.leagueShortName} · {f.prediction.plusOneRule === 'btts' ? 'BTTS rule >= 56%' : 'Fallback rule'}
          </p>
          <p className="mt-1 truncate font-display text-base font-extrabold text-paper">
            {f.home.shortName} v {f.away.shortName}
          </p>
          <p className="text-xs text-paper/75">{f.prediction.plusOne.label}</p>
        </div>
        <span className="rounded-xl bg-lime px-3 py-2 font-mono text-sm font-bold text-ink">
          {pct(f.prediction.plusOne.probability)}
        </span>
      </Link>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="Featured Plus 1 angles"
      eyebrow="ParliaBet Predictions"
      title="Featured second angles"
      emptyMessage="No featured Plus 1 picks available right now."
      tone="dark"
      intervalMs={5000}
    />
  )
}

export function PerformanceMetricsCarousel({
  metrics,
}: {
  metrics: Array<{ id: string; label: string; value: string; sub: string }>
}) {
  const slides = metrics.map((m) => ({
    id: `perf-${m.id}`,
    content: (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 p-4">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-moss">{m.label}</p>
          <p className="mt-1 text-xs text-muted-foreground">{m.sub}</p>
        </div>
        <span className="font-display text-3xl font-extrabold tabular-nums tracking-[-0.04em] text-ink">
          {m.value}
        </span>
      </div>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="Verified performance metrics"
      eyebrow="ParliaBet Statistics"
      title="On-the-record metrics"
      tone="light"
      intervalMs={4600}
    />
  )
}

export function MatchCentreCarousel({
  items,
}: {
  items: Array<{ id: string; eyebrow: string; title: string; detail: string; metric: string; href?: string }>
}) {
  const slides = items.map((item) => {
    const inner = (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 p-4 transition-colors hover:bg-card">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-moss">{item.eyebrow}</p>
          <p className="mt-0.5 truncate font-display text-base font-extrabold text-ink">{item.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{item.detail}</p>
        </div>
        <span className="shrink-0 rounded-xl bg-ink px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-lime">
          {item.metric}
        </span>
      </div>
    )
    return {
      id: item.id,
      content: item.href ? (
        <a href={item.href} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {inner}
        </a>
      ) : (
        inner
      ),
    }
  })

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="Match centre highlights"
      eyebrow="ParliaBet Match Centre"
      title="Key match angles"
      tone="light"
      intervalMs={4800}
    />
  )
}

export function ClubHighlightsCarousel({
  clubName,
  items,
}: {
  clubName: string
  items: Array<{ id: string; label: string; value: string; detail: string }>
}) {
  const slides = items.map((item) => ({
    id: item.id,
    content: (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 p-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-moss">{item.label}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{item.detail}</p>
        </div>
        <span className="shrink-0 font-display text-2xl font-extrabold tabular-nums tracking-[-0.04em] text-ink">
          {item.value}
        </span>
      </div>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel={`${clubName} club highlights`}
      eyebrow="Featured Club"
      title={`${clubName} snapshot`}
      tone="light"
      intervalMs={4800}
    />
  )
}

export function SavedPicksCarousel({
  picks,
}: {
  picks: Array<{
    id: string
    fixtureId: string
    matchLabel: string
    selection: string
    statusLabel: string
    metric: string
  }>
}) {
  const slides = picks.slice(0, 6).map((pick) => (
    {
      id: `saved-${pick.id}`,
      content: (
        <Link
          href={`/match/${pick.fixtureId}`}
          prefetch={false}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 p-4 transition-colors hover:bg-card"
        >
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-moss">{pick.statusLabel}</p>
            <p className="mt-0.5 truncate font-display text-base font-extrabold text-ink">{pick.matchLabel}</p>
            <p className="text-xs text-muted-foreground">{pick.selection}</p>
          </div>
          <span className="shrink-0 rounded-xl bg-lime px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-ink">
            {pick.metric}
          </span>
        </Link>
      ),
    }
  ))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="Saved picks highlight strip"
      eyebrow="Saved Picks"
      title="Recent ledger entries"
      emptyMessage="No tracked picks available right now."
      tone="light"
      intervalMs={4800}
    />
  )
}

const SETTINGS_SHORTCUTS = [
  { id: 'sc-card', label: 'Matchday Card', desc: 'Filter live fixtures by date, league or club', href: '/card' },
  { id: 'sc-watch', label: 'Watch Centre', desc: 'Authorised football highlights & official portals', href: '/watch' },
  { id: 'sc-weather', label: 'Weather Intelligence', desc: 'Verified stadium kick-off conditions', href: '/weather' },
  { id: 'sc-wire', label: 'Insider Wire', desc: 'South African & international news intelligence', href: '/wire' },
  { id: 'sc-standings', label: 'Standings', desc: 'Full tables with home/away splits and ratings', href: '/standings' },
]

export function SettingsShortcutsCarousel() {
  const slides = SETTINGS_SHORTCUTS.map((sc) => ({
    id: sc.id,
    content: (
      <Link
        href={sc.href}
        prefetch={false}
        className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 p-4 transition-colors hover:bg-card"
      >
        <div className="min-w-0">
          <p className="font-display text-base font-extrabold text-ink">{sc.label}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{sc.desc}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-lime">
          Open
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </span>
      </Link>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="ParliaBet feature shortcuts"
      eyebrow="Shortcuts"
      title="Jump to any section"
      tone="light"
      intervalMs={5000}
    />
  )
}

const SUPPORT_TOPICS = [
  { id: 'sup-method', label: 'Model Methodology', desc: 'Understand ratings, expected goals & fair odds', href: '/methodology' },
  { id: 'sup-perf', label: 'Track Record', desc: 'Inspect verified hit rates and graded splits', href: '/performance' },
  { id: 'sup-resp', label: 'Responsible Play', desc: '18+ boundaries and healthy research habits', href: '/responsible-play' },
  { id: 'sup-privacy', label: 'Privacy & Storage', desc: 'How local preferences stay on your device', href: '/privacy' },
]

export function SupportTopicsCarousel() {
  const slides = SUPPORT_TOPICS.map((topic) => ({
    id: topic.id,
    content: (
      <Link
        href={topic.href}
        prefetch={false}
        className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/85 p-4 transition-colors hover:bg-card"
      >
        <div className="min-w-0">
          <p className="font-display text-base font-extrabold text-ink">{topic.label}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{topic.desc}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-lime">
          Read
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </span>
      </Link>
    ),
  }))

  return (
    <DynamicCarousel
      slides={slides}
      ariaLabel="Help and support topics"
      eyebrow="Help Topics"
      title="Explore documentation"
      tone="light"
      intervalMs={5000}
    />
  )
}

