import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, Tv } from 'lucide-react'
import { MatchMomentumPitch } from '@/components/immersive/match-momentum-pitch'
import { EntityNewsSection } from '@/components/pni/entity-news-section'
import { WeatherCard } from '@/components/weather/weather-card'
import { ForecastDiagnostics } from '@/components/match/forecast-diagnostics'
import { GoalForecast } from '@/components/match/goal-forecast'
import { IndicatorCharts } from '@/components/match/indicator-charts'
import { IndicatorSnapshot, IndicatorsUnavailable } from '@/components/match/indicator-snapshot'
import { LineupsPitch } from '@/components/match/lineups-pitch'
import { MarketBoard } from '@/components/match/market-board'
import { MatchCentreTabs, type MatchTabPanel } from '@/components/match/match-centre-tabs'
import { MatchFacts, RelatedReads } from '@/components/match/match-sidebar'
import { MatchHero } from '@/components/match/match-hero'
import { PlayerWatch } from '@/components/match/player-watch'
import { StandingsPanel } from '@/components/match/standings-panel'
import { TeamCompare } from '@/components/match/team-compare'
import { Verdict } from '@/components/match/verdict'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getFixtureById, getMatchweek, getMatchExtras } from '@/lib/feed'
import { pct } from '@/lib/format'
import { getFixtureIndicators } from '@/lib/indicators'
import { getPniNewsForMatch } from '@/lib/pni/engine'
import { getStadiumWeather } from '@/lib/weather/provider'
import { findVerifiedStadium } from '@/lib/weather/stadiums'

export const revalidate = 120

type MatchPageProps = {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: MatchPageProps): Promise<Metadata> {
  const { id } = await params
  const fixture = await getFixtureById(decodeURIComponent(id))

  if (!fixture) {
    return {
      title: 'Match read not found',
      description: 'This fixture is not on the current Parliabet card.',
    }
  }

  const { home, away, prediction } = fixture
  const title = `${home.shortName} vs ${away.shortName} prediction — goals, BTTS & Plus 1`
  const description = `${fixture.leagueShortName} read: ${prediction.banker.label} at ${pct(
    prediction.banker.probability,
  )}, Plus 1 ${prediction.plusOne.label} at ${pct(
    prediction.plusOne.probability,
  )}. Expected goals ${prediction.goals.homeXg.toFixed(2)}–${prediction.goals.awayXg.toFixed(
    2,
  )} and 25 modelled markets.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      siteName: 'PARLIABET',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

export default async function MatchPage({ params }: MatchPageProps) {
  const { id } = await params
  const fixtureId = decodeURIComponent(id)
  const fixture = await getFixtureById(fixtureId)

  if (!fixture) notFound()

  const verifiedStadium = findVerifiedStadium({
    venue: fixture.venue,
    homeTeam: fixture.home.name,
  })

  const [extras, matchweek, indicators, matchNews, stadiumWeather] = await Promise.all([
    getMatchExtras(fixtureId),
    getMatchweek(),
    getFixtureIndicators(fixture).catch((error) => {
      console.log('[indicators] Unavailable for fixture:', fixtureId, error)
      return null
    }),
    getPniNewsForMatch(fixture.home.name, fixture.away.name, fixture.leagueSlug, 6).catch(() => []),
    verifiedStadium
      ? getStadiumWeather(verifiedStadium, fixture.date).catch(() => null)
      : Promise.resolve(null),
  ])

  const homePlayers = extras?.homePlayers ?? []
  const awayPlayers = extras?.awayPlayers ?? []
  const related = extras?.related ?? []
  const lineups = extras?.lineups ?? { home: null, away: null }
  const standings = extras?.standings ?? null
  const hasLineups = Boolean(lineups.home || lineups.away)

  // Cleanly grouped SofaScore/ESPN tabbed panels — zero endless vertical scrolling
  const panels: MatchTabPanel[] = [
    {
      id: 'overview',
      label: 'Overview',
      content: (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-5 text-ink lg:col-span-8">
            <Verdict fixture={fixture} />
            <GoalForecast fixture={fixture} />
            <TeamCompare fixture={fixture} />
          </div>
          <aside className="flex min-w-0 flex-col gap-5 text-ink lg:col-span-4">
            <ForecastDiagnostics
              fixture={fixture}
              dataMode={matchweek.dataMode}
              generatedAt={matchweek.generatedAt}
            />
            {stadiumWeather ? <WeatherCard forecast={stadiumWeather} compact /> : null}
            <MatchFacts fixture={fixture} generatedAt={matchweek.generatedAt} />
            <RelatedReads related={related} />
          </aside>
        </div>
      ),
    },
    {
      id: 'stats',
      label: 'Stats',
      content: (
        <div className="flex flex-col gap-5 text-ink">
          <MatchMomentumPitch fixture={fixture} />
          {indicators ? (
            <>
              <IndicatorSnapshot
                homeName={fixture.home.shortName}
                awayName={fixture.away.shortName}
                leagueName={fixture.leagueShortName}
                snapshot={indicators.snapshot}
                homeHistory={indicators.homeHistory}
                awayHistory={indicators.awayHistory}
              />
              <IndicatorCharts
                homeTeam={fixture.home.shortName}
                awayTeam={fixture.away.shortName}
                homeHistory={indicators.homeHistory}
                awayHistory={indicators.awayHistory}
              />
            </>
          ) : (
            <IndicatorsUnavailable />
          )}
        </div>
      ),
    },
    {
      id: 'lineups',
      label: 'Lineups',
      content: (
        <div className="flex flex-col gap-5 text-ink">
          {hasLineups ? (
            <LineupsPitch
              home={{
                name: fixture.home.name,
                shortName: fixture.home.shortName,
                logo: fixture.home.logo,
                lineup: lineups.home,
              }}
              away={{
                name: fixture.away.name,
                shortName: fixture.away.shortName,
                logo: fixture.away.logo,
                lineup: lineups.away,
              }}
            />
          ) : (
            <div className="glass-obsidian-card rounded-3xl p-6 text-center text-paper">
              <p className="font-display text-base font-bold">Confirmed lineups not released yet</p>
              <p className="mt-1 text-xs text-paper/60">
                Official starting XIs usually appear 45–60 minutes before kickoff. Season player output is shown below.
              </p>
            </div>
          )}
          <PlayerWatch
            fixture={fixture}
            homePlayers={homePlayers}
            awayPlayers={awayPlayers}
          />
        </div>
      ),
    },
    {
      id: 'markets',
      label: 'Markets',
      content: (
        <div className="text-ink">
          <MarketBoard fixture={fixture} />
        </div>
      ),
    },
    ...(standings
      ? [
          {
            id: 'table' as const,
            label: 'Table',
            content: (
              <div className="text-ink">
                <StandingsPanel
                  standings={standings}
                  highlightTeamIds={[fixture.home.id, fixture.away.id]}
                  highlightLabel="In this match"
                  fullTableHref={`/standings?league=${standings.leagueSlug}&team=${fixture.home.id}`}
                  description={`Where ${fixture.home.shortName} and ${fixture.away.shortName} sit in the ${standings.leagueName} ${standings.seasonLabel} table, with the Parliabet average squad rating and the competition places marked.`}
                />
              </div>
            ),
          },
        ]
      : []),
    {
      id: 'news',
      label: 'News',
      content: (
        <div className="text-ink">
          <EntityNewsSection
            articles={matchNews}
            eyebrow="Match Intelligence"
            title="Squad news & reports"
            emptyText={`No verified match-specific headlines returned for ${fixture.home.shortName} vs ${fixture.away.shortName} right now. Probabilities stand purely on match data.`}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] space-y-4 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-paper/55">
            <Link
              href="/card"
              prefetch={false}
              className="inline-flex items-center gap-1 font-semibold text-paper transition-colors hover:text-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            >
              <ChevronLeft aria-hidden="true" className="size-3.5" />
              Fixtures
            </Link>
            <span aria-hidden="true">/</span>
            <span>{fixture.leagueShortName}</span>
            <span aria-hidden="true">/</span>
            <span className="text-paper/85">
              {fixture.home.shortName} vs {fixture.away.shortName}
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/watch"
              prefetch={false}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 text-[11px] font-bold text-paper transition-colors hover:border-lime/50 hover:text-lime"
            >
              <Tv aria-hidden="true" className="size-3.5 text-lime" />
              Watch options
            </Link>
            {stadiumWeather ? (
              <Link
                href="/weather"
                prefetch={false}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 text-[11px] font-semibold text-paper/85 transition-colors hover:border-lime/50 hover:text-lime"
              >
                {Math.round(stadiumWeather.temperatureC)}°C · {stadiumWeather.conditionLabel}
              </Link>
            ) : null}
          </div>
        </div>

        <MatchHero fixture={fixture} />

        {matchweek.dataMode === 'snapshot' ? (
          <div
            role="status"
            className="rounded-2xl border border-amber/30 bg-amber/10 px-4 py-3 text-xs leading-relaxed text-paper"
          >
            {matchweek.dataNote}
          </div>
        ) : null}

        <MatchCentreTabs panels={panels} />
      </main>
      <SiteFooter />
    </div>
  )
}
