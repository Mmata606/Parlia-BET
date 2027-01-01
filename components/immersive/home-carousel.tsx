'use client'

import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { formatKickoff } from '@/lib/format'
import type { EnrichedFixture, InsiderItem } from '@/lib/types'
import { TeamLogo } from '../team-logo'
import { BrandFeatureBadge } from './brand-badge'
import { DynamicCarousel, type CarouselSlide } from './dynamic-carousel'
import { LiveIndicator } from './live-indicator'

/**
 * STRICT HOMEPAGE CAROUSEL RULE:
 * Contains ONLY:
 *  - Football matches scheduled for the current day (`fixture.dateKey === todayKey`)
 *  - Latest football news headlines
 * Zero advertisements, unrelated stats, future-day fixtures, or promos.
 */
export function HomeCarousel({
  todayFixtures,
  latestHeadlines,
}: {
  todayFixtures: EnrichedFixture[]
  latestHeadlines: InsiderItem[]
}) {
  const slides: CarouselSlide[] = []

  // Today's scheduled matches ONLY
  for (const fixture of todayFixtures.slice(0, 5)) {
    slides.push({
      id: `today-${fixture.id}`,
      content: (
        <Link
          href={`/match/${fixture.id}`}
          prefetch={false}
          className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-paper/15 bg-paper/[0.06] p-4 transition-colors hover:bg-paper/[0.11] sm:p-5"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {fixture.status === 'in' ? (
                <LiveIndicator label={fixture.progress || 'Live'} />
              ) : (
                <span className="rounded-full bg-lime px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-ink">
                  Today · {fixture.status === 'post' ? 'FT' : `${formatKickoff(fixture.date)} SAST`}
                </span>
              )}
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-paper/65">
                {fixture.leagueShortName}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <div className="flex shrink-0 items-center">
                <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="md" className="badge-depth" />
                <TeamLogo src={fixture.away.logo} name={fixture.away.name} size="md" className="badge-depth -ml-2" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-extrabold tracking-[-0.03em] text-paper sm:text-xl">
                  {fixture.home.shortName} v {fixture.away.shortName}
                </p>
                {fixture.homeScore !== null && fixture.awayScore !== null ? (
                  <p className="score-change-pop font-mono text-xs font-medium text-lime">
                    Score {fixture.homeScore} – {fixture.awayScore}
                  </p>
                ) : (
                  <p className="font-mono text-[11px] text-paper/65">
                    {fixture.venue || 'Venue confirmed on match sheet'}
                  </p>
                )}
              </div>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lime px-4 py-2 text-xs font-extrabold text-ink transition-transform group-hover:translate-x-0.5">
            Match Centre
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </span>
        </Link>
      ),
    })
  }

  // Latest football news headlines ONLY
  for (const item of latestHeadlines.slice(0, 5)) {
    const safeUrl = /^https?:\/\//i.test(item.url) ? item.url : '/wire'
    slides.push({
      id: `news-${item.id}`,
      content: (
        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-paper/15 bg-paper/[0.06] p-4 transition-colors hover:bg-paper/[0.11] sm:p-5"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-lime border border-lime/35">
                Latest headline
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-paper/65">
                {item.source} · {item.timeLabel}
              </span>
            </div>
            <p className="mt-2.5 line-clamp-2 font-display text-base font-extrabold leading-snug tracking-[-0.02em] text-paper group-hover:underline sm:text-xl">
              {item.title}
            </p>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-paper/25 px-4 py-2 text-xs font-bold text-paper group-hover:border-lime group-hover:text-lime">
            Read source
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </span>
        </a>
      ),
    })
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <BrandFeatureBadge feature="live" tone="light" />
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          Today&apos;s fixtures &amp; latest headlines only
        </span>
      </div>
      <DynamicCarousel
        slides={slides}
        ariaLabel="Today's matches and latest football headlines"
        eyebrow="Matchday Feed"
        title="Today & latest headlines"
        emptyMessage="No matches scheduled for today and no fresh headlines right now."
        tone="dark"
        intervalMs={5500}
      />
    </div>
  )
}
