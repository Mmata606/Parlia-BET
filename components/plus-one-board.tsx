'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronDown, Plus } from 'lucide-react'
import { formatKickoff, formatShortDate, pct } from '@/lib/format'
import { formatFairOdds, useAppSettings } from '@/lib/settings'
import type { EnrichedFixture } from '@/lib/types'
import { cn } from '@/lib/utils'
import { TeamLogo } from './team-logo'

type MarketFilter = 'all' | 'btts' | 'over15' | 'over25' | 'other'

function classifyPlusOne(fixture: EnrichedFixture): MarketFilter {
  const settleMarket = fixture.prediction.plusOne.settle?.market
  const label = fixture.prediction.plusOne.label.toLowerCase()
  if (
    fixture.prediction.plusOneRule === 'btts' ||
    settleMarket === 'btts' ||
    label.includes('both teams')
  ) {
    return 'btts'
  }
  if (settleMarket === 'over15' || label.includes('over 1.5')) return 'over15'
  if (label.includes('over 2.5')) return 'over25'
  return 'other'
}

const FILTER_OPTIONS: { key: MarketFilter; label: string }[] = [
  { key: 'all', label: 'All angles' },
  { key: 'btts', label: 'BTTS' },
  { key: 'over15', label: 'Over 1.5' },
  { key: 'over25', label: 'Over 2.5' },
  { key: 'other', label: 'Other angles' },
]

export function PlusOneBoard({ fixtures }: { fixtures: EnrichedFixture[] }) {
  const { settings } = useAppSettings()
  const [filter, setFilter] = useState<MarketFilter>('all')
  const [explainerOpen, setExplainerOpen] = useState(false)

  const counts = useMemo(() => {
    const map: Record<MarketFilter, number> = {
      all: fixtures.length,
      btts: 0,
      over15: 0,
      over25: 0,
      other: 0,
    }
    for (const fixture of fixtures) {
      map[classifyPlusOne(fixture)] += 1
    }
    return map
  }, [fixtures])

  const sorted = useMemo(() => {
    return [...fixtures]
      .filter((fixture) => filter === 'all' || classifyPlusOne(fixture) === filter)
      .sort(
        (a, b) =>
          b.prediction.plusOne.probability - a.prediction.plusOne.probability,
      )
  }, [fixtures, filter])

  return (
    <div className="space-y-5">
      <section className="turf-stripes overflow-hidden rounded-[28px] bg-lime p-6 text-ink paper-shadow sm:p-8 lg:p-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/65">
              Plus 1
            </p>
            <h1 className="mt-2 text-balance font-display text-[clamp(2.3rem,5.5vw,4.2rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
              The second angle.
            </h1>
          </div>
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-lime">
            <Plus aria-hidden="true" className="size-6" />
          </span>
        </div>

        <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-ink/75 sm:text-base">
          Every fixture on the card carries a secondary pick sorted by model
          probability — never repeating the straight-result banker.
        </p>

        <div className="mt-5 overflow-hidden rounded-2xl border border-ink/15 bg-card/85">
          <button
            type="button"
            aria-expanded={explainerOpen}
            onClick={() => setExplainerOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-bold text-ink transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink"
          >
            <span>How the 56% BTTS rule works</span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'size-4 shrink-0 text-ink/70 transition-transform',
                explainerOpen && 'rotate-180',
              )}
            />
          </button>
          {explainerOpen ? (
            <div className="border-t border-ink/10 px-4 py-3.5 text-sm leading-relaxed text-ink/80">
              <p>
                For every match, Parliabet checks{' '}
                <strong className="font-bold text-ink">Both Teams To Score (Yes)</strong>{' '}
                first. When the goal model rates BTTS at{' '}
                <strong className="font-bold text-ink">56% or higher</strong>, it
                automatically takes the Plus 1 slot.
              </p>
              <p className="mt-2">
                When BTTS stays below 56%, the engine drops to the strongest
                non-conflicting fallback angle — such as Over 1.5 goals, Over 2.5,
                Under 3.5, or a team total — so you always get a clean secondary
                read alongside the banker.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="rounded-3xl border border-ink/10 bg-card p-4 paper-shadow sm:p-6">
        <div
          role="group"
          aria-label="Filter Plus 1 market"
          className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap"
        >
          {FILTER_OPTIONS.filter(
            (opt) => opt.key === 'all' || counts[opt.key] > 0 || opt.key === 'btts' || opt.key === 'over15' || opt.key === 'over25',
          ).map((option) => {
            const active = filter === option.key
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.key)}
                className={cn(
                  'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-ink bg-ink text-lime'
                    : 'border-ink/12 bg-card text-ink/80 hover:bg-secondary',
                )}
              >
                {option.label}
                <span
                  className={cn(
                    'font-mono text-[10px]',
                    active ? 'text-lime/75' : 'text-muted-foreground',
                  )}
                >
                  {counts[option.key]}
                </span>
              </button>
            )
          })}
        </div>

        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          Showing {sorted.length} {sorted.length === 1 ? 'pick' : 'picks'} · sorted by
          probability (highest first)
        </p>

        {sorted.length > 0 ? (
          <ul className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-card">
            {sorted.map((fixture) => {
              const pick = fixture.prediction.plusOne
              const isBtts = fixture.prediction.plusOneRule === 'btts'
              return (
                <li key={fixture.id}>
                  <Link
                    href={`/match/${fixture.id}`}
                    prefetch={false}
                    className="group block px-4 py-4 transition-colors hover:bg-secondary/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                          <span className="rounded-md bg-ink px-1.5 py-0.5 text-[9px] text-lime">
                            {fixture.leagueCode}
                          </span>
                          <span>{fixture.leagueShortName}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatShortDate(fixture.dateKey)} · {formatKickoff(fixture.date)} SAST
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-2.5">
                          <span className="flex shrink-0 items-center">
                            <TeamLogo src={fixture.home.logo} name={fixture.home.name} size="sm" />
                            <TeamLogo
                              src={fixture.away.logo}
                              name={fixture.away.name}
                              size="sm"
                              className="-ml-1.5"
                            />
                          </span>
                          <p className="min-w-0 truncate font-display text-[16px] font-bold tracking-[-0.02em] text-ink">
                            {fixture.home.shortName}{' '}
                            <span className="font-medium text-muted-foreground">v</span>{' '}
                            {fixture.away.shortName}
                          </p>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-lime px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-ink">
                            {isBtts ? 'BTTS >= 56%' : 'Fallback'}
                          </span>
                          <span className="font-display text-[17px] font-extrabold tracking-[-0.03em] text-ink">
                            {pick.label}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-4 border-t border-ink/10 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <div className="flex items-baseline gap-2 sm:flex-col sm:items-end sm:gap-1">
                          <span className="font-display text-2xl font-extrabold leading-none tracking-[-0.04em] text-ink">
                            {pct(pick.probability)}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {formatFairOdds(pick.probability, settings.oddsFormat)} fair
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-moss group-hover:text-ink">
                          Read match
                          <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${Math.round(pick.probability * 100)}%` }}
                      />
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-ink/15 px-5 py-12 text-center">
            <p className="font-display text-xl font-extrabold text-ink">
              No Plus 1 picks match this market right now.
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Switch back to All angles to view the full card sorted by probability.
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-4 inline-flex h-10 items-center rounded-full bg-ink px-5 text-xs font-bold text-lime"
            >
              Show all angles
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
