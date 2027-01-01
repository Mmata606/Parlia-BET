import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { WorldFixture } from '@/lib/world/types'
import { cn } from '@/lib/utils'

function TeamBadge({ name, logo, abbr }: { name: string; logo: string; abbr: string }) {
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logo}
        alt={name}
        width={24}
        height={24}
        loading="lazy"
        className="size-6 shrink-0 object-contain"
      />
    )
  }
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary font-mono text-[9px] font-bold text-ink">
      {abbr.slice(0, 3)}
    </span>
  )
}

export function WorldFixtureRow({ fixture }: { fixture: WorldFixture }) {
  const href = `/competitions/${encodeURIComponent(fixture.competitionId)}/match/${encodeURIComponent(fixture.eventId)}`
  const isLive = fixture.status === 'in'
  const isDone = fixture.status === 'post'

  return (
    <Link
      href={href}
      prefetch={false}
      className="group flex items-center gap-3 rounded-2xl border border-ink/10 bg-card px-3.5 py-3 transition-colors hover:border-ink/25 hover:bg-secondary/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-4 sm:px-4"
    >
      {/* Status / Time */}
      <div className="w-14 shrink-0 text-center">
        <span
          className={cn(
            'inline-flex rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums',
            isLive
              ? 'bg-lime text-ink'
              : isDone
                ? 'bg-ink text-paper'
                : 'bg-secondary text-ink',
          )}
        >
          {fixture.statusDetail}
        </span>
      </div>

      {/* Teams */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <TeamBadge
              name={fixture.home.name}
              logo={fixture.home.logo}
              abbr={fixture.home.abbreviation}
            />
            <span className="truncate text-[13px] font-bold text-ink sm:text-sm">
              {fixture.home.shortName}
            </span>
          </div>
          <span className="font-mono text-sm font-bold tabular-nums text-ink">
            {fixture.homeScore !== null ? fixture.homeScore : '–'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <TeamBadge
              name={fixture.away.name}
              logo={fixture.away.logo}
              abbr={fixture.away.abbreviation}
            />
            <span className="truncate text-[13px] font-bold text-ink sm:text-sm">
              {fixture.away.shortName}
            </span>
          </div>
          <span className="font-mono text-sm font-bold tabular-nums text-ink">
            {fixture.awayScore !== null ? fixture.awayScore : '–'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5 font-mono text-[10px] text-muted-foreground">
          <span className="truncate">{fixture.competitionShortName}</span>
          <span aria-hidden="true">·</span>
          <span>{fixture.country}</span>
          {fixture.venue ? (
            <>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden truncate sm:inline">{fixture.venue}</span>
            </>
          ) : null}
        </div>
      </div>

      <ChevronRight
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
      />
    </Link>
  )
}
