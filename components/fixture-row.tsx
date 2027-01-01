'use client'

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { formatKickoff, pct } from '@/lib/format'
import { formatFairOdds, useAppSettings, type MarketView, type OddsFormat } from '@/lib/settings'
import type { BoardFixture } from '@/lib/types'
import { cn } from '@/lib/utils'
import { FormDots } from './form-dots'
import { TeamLogo } from './team-logo'

function ProbabilityCells({
  fixture,
  compact = false,
  oddsFormat = 'decimal',
}: {
  fixture: BoardFixture
  compact?: boolean
  oddsFormat?: OddsFormat
}) {
  const cells = [
    { label: '1', value: fixture.homeWin, selected: fixture.banker.side === 'home' },
    { label: 'X', value: fixture.draw, selected: fixture.banker.side === 'draw' },
    { label: '2', value: fixture.awayWin, selected: fixture.banker.side === 'away' },
  ]

  return (
    <div
      aria-hidden="true"
      className={cn('grid grid-cols-3 gap-1.5', compact && 'gap-1')}
    >
      {cells.map((cell) => (
        <div
          key={cell.label}
          className={cn(
            compact
              ? 'flex items-center justify-center gap-1 rounded-md border border-ink/10 bg-secondary/50 px-1 py-0.5 text-center'
              : 'rounded-xl bg-secondary px-2 py-2.5 text-center',
            cell.selected && 'border-ink bg-ink text-paper',
          )}
        >
          <span
            className={cn(
              'font-mono font-semibold uppercase leading-none',
              compact ? 'text-[9px] tracking-[0.06em]' : 'block text-[10px] tracking-[0.12em]',
              cell.selected ? 'text-lime' : 'text-ink/60',
            )}
          >
            {cell.label}
          </span>
          <span
            className={cn(
              'font-mono font-bold leading-none tabular-nums',
              compact ? 'text-[11px]' : 'mt-1.5 block text-[13px] tracking-[-0.04em]',
            )}
          >
            {pct(cell.value)}
          </span>
          <span
            className={cn(
              'font-mono leading-none tabular-nums',
              compact
                ? 'hidden text-[9px] min-[380px]:inline'
                : 'mt-1 block text-[9px]',
              cell.selected ? 'text-paper/65' : 'text-muted-foreground',
            )}
          >
            {formatFairOdds(cell.value, oddsFormat)}
          </span>
        </div>
      ))}
    </div>
  )
}

function MatchStatus({
  fixture,
  compact = false,
}: {
  fixture: BoardFixture
  compact?: boolean
}) {
  if (fixture.status === 'in') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-medium leading-none text-ink">
        <span
          aria-hidden="true"
          className="size-1.5 animate-pulse rounded-full bg-destructive"
        />
        {fixture.progress || fixture.statusDetail || 'LIVE'}
      </span>
    )
  }

  if (fixture.status === 'post') {
    return (
      <span className="font-mono text-[12px] font-medium uppercase leading-none text-ink/65">
        FT
      </span>
    )
  }

  return (
    <span className="flex flex-col gap-1">
      <span
        className={cn(
          'font-mono font-medium leading-none tracking-[-0.02em] text-ink',
          compact ? 'text-[14px]' : 'text-sm',
        )}
      >
        {formatKickoff(fixture.date)}
      </span>
      <span className="font-mono text-[9px] uppercase leading-none tracking-[0.1em] text-ink/55">
        SAST
      </span>
    </span>
  )
}

function PickChips({
  fixture,
  marketOrder,
  oddsFormat,
  compact = false,
}: {
  fixture: BoardFixture
  marketOrder: MarketView
  oddsFormat: OddsFormat
  compact?: boolean
}) {
  const bankerChip = (
    <span
      key="banker"
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full bg-ink font-bold leading-none text-paper',
        compact ? 'px-1.5 py-[3px] text-[10px]' : 'max-w-full gap-1.5 py-1.5 pl-3 pr-3 text-[12px]',
      )}
    >
      <span className={cn('font-mono font-medium uppercase text-lime', compact ? 'text-[8px] tracking-[0.05em]' : 'text-[9px] tracking-[0.1em]')}>
        {compact ? 'B' : 'Banker'}
      </span>
      <span className="truncate tabular-nums">
        {fixture.banker.shortLabel} {pct(fixture.banker.probability)}
        {compact ? '' : ` (${formatFairOdds(fixture.banker.probability, oddsFormat)})`}
      </span>
    </span>
  )

  const plusOneChip = (
    <span
      key="plus1"
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full bg-lime font-bold leading-none text-ink',
        compact ? 'px-1.5 py-[3px] text-[10px]' : 'max-w-full gap-1.5 py-1.5 pl-3 pr-3 text-[12px]',
      )}
    >
      <span className={cn('font-mono font-medium uppercase text-ink/70', compact ? 'text-[8px] tracking-[0.05em]' : 'text-[9px] tracking-[0.1em]')}>
        {compact ? '+1' : 'Plus 1'}
      </span>
      <span className="truncate tabular-nums">
        {fixture.plusOne.shortLabel} {pct(fixture.plusOne.probability)}
        {compact ? '' : ` (${formatFairOdds(fixture.plusOne.probability, oddsFormat)})`}
      </span>
    </span>
  )

  return (
    <div
      className={cn(
        'flex items-center',
        compact
          ? 'no-scrollbar mt-1 gap-1 overflow-x-auto'
          : 'mt-3 flex-wrap gap-2',
      )}
    >
      {marketOrder === 'plus1' ? [plusOneChip, bankerChip] : [bankerChip, plusOneChip]}
    </div>
  )
}

export function FixtureRow({
  fixture,
  showLeague = false,
}: {
  fixture: BoardFixture
  showLeague?: boolean
}) {
  const { settings } = useAppSettings()
  const statusLabel =
    fixture.status === 'in'
      ? `Live, ${fixture.progress || fixture.statusDetail}`
      : fixture.status === 'post'
        ? `Full time, ${fixture.homeScore ?? 0}–${fixture.awayScore ?? 0}`
        : `${formatKickoff(fixture.date)} SAST`

  const label = `${fixture.home.name} versus ${fixture.away.name}, ${fixture.leagueShortName}, ${statusLabel}. Banker: ${fixture.banker.label} at ${pct(fixture.banker.probability)}. Plus 1: ${fixture.plusOne.label} at ${pct(fixture.plusOne.probability)}. Open the full read.`

  return (
    <Link
      href={`/match/${fixture.id}`}
      prefetch={false}
      aria-label={label}
      className="group block border-b border-ink/10 px-2.5 py-2 transition-colors last:border-b-0 hover:bg-secondary/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5 sm:py-3.5"
    >
      {/* Desktop */}
      <div className="hidden items-center gap-4 md:grid md:grid-cols-[60px_minmax(0,1fr)_276px_20px]">
        <div className="min-w-0">
          <MatchStatus fixture={fixture} />
          {showLeague ? (
            <span className="mt-1.5 block truncate font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
              {fixture.leagueShortName}
            </span>
          ) : null}
        </div>

        <div className="min-w-0">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <div className="flex min-w-0 items-center justify-end gap-2.5">
              <span className="min-w-0 text-right">
                <span className="block truncate font-display text-[16px] font-bold leading-tight tracking-[-0.02em] text-ink">
                  {fixture.home.shortName}
                </span>
                <FormDots form={fixture.home.form} size="sm" className="mt-1 justify-end" />
              </span>
              <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="md" />
            </div>

            {fixture.status === 'pre' ? (
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                vs
              </span>
            ) : (
              <span className="rounded-lg bg-ink px-2.5 py-1.5 font-mono text-sm font-medium leading-none text-paper">
                {fixture.homeScore ?? 0}–{fixture.awayScore ?? 0}
              </span>
            )}

            <div className="flex min-w-0 items-center gap-2.5">
              <TeamLogo src={fixture.away.logo} name={fixture.away.name} size="md" />
              <span className="min-w-0">
                <span className="block truncate font-display text-[16px] font-bold leading-tight tracking-[-0.02em] text-ink">
                  {fixture.away.shortName}
                </span>
                <FormDots form={fixture.away.form} size="sm" className="mt-1" />
              </span>
            </div>
          </div>

          <PickChips
            fixture={fixture}
            marketOrder={settings.defaultMarketView}
            oddsFormat={settings.oddsFormat}
          />
        </div>

        <ProbabilityCells fixture={fixture} oddsFormat={settings.oddsFormat} />

        <ChevronRight
          aria-hidden="true"
          className="size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
        />
      </div>

      {/* Mobile — compact density to display more fixtures per screen */}
      <div className="md:hidden">
        <div className="flex items-center gap-2">
          <div className="w-[42px] shrink-0">
            <MatchStatus fixture={fixture} compact />
            {showLeague ? (
              <span className="mt-0.5 block truncate font-mono text-[8.5px] uppercase tracking-[0.06em] text-ink/60">
                {fixture.leagueCode}
              </span>
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            {[fixture.home, fixture.away].map((team) => (
              <div key={team.name} className="flex min-w-0 items-center gap-1.5">
                <TeamLogo src={team.logo} name={team.name} size="sm" />
                <span className="min-w-0 flex-1 truncate font-display text-[13px] font-bold leading-tight tracking-[-0.02em] text-ink">
                  {team.shortName}
                </span>
                <FormDots
                  form={team.form}
                  size="sm"
                  className="hidden min-[410px]:inline-flex"
                />
              </div>
            ))}
          </div>

          <div className="flex shrink-0 flex-col items-end">
            {fixture.status === 'pre' ? (
              <ChevronRight
                aria-hidden="true"
                className="size-3.5 text-ink/50 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            ) : (
              <span className="rounded bg-ink px-1.5 py-0.5 font-mono text-[11.5px] font-bold leading-none tabular-nums text-paper">
                {fixture.homeScore ?? 0}–{fixture.awayScore ?? 0}
              </span>
            )}
          </div>
        </div>

        <div className="mt-1">
          <ProbabilityCells
            fixture={fixture}
            compact
            oddsFormat={settings.oddsFormat}
          />
        </div>

        <PickChips
          fixture={fixture}
          marketOrder={settings.defaultMarketView}
          oddsFormat={settings.oddsFormat}
          compact
        />
      </div>
    </Link>
  )
}
