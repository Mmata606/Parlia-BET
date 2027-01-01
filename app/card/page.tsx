import type { Metadata } from 'next'
import { MatchdayBoard } from '@/components/matchday-board'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { toBoardFixture } from '@/lib/board'
import { getMatchweek } from '@/lib/feed'
import { LEAGUE_BY_SLUG } from '@/lib/leagues'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'The Card — fixtures, probabilities & picks',
  description:
    'Filter every fixture on the Parliabet matchday card by date, competition, or club. Straight-result banker and Plus 1 second angle on every row.',
}

type CardPageProps = {
  searchParams: Promise<{ date?: string; league?: string }>
}

export default async function CardPage({ searchParams }: CardPageProps) {
  const params = await searchParams
  const matchweek = await getMatchweek()
  const boardFixtures = matchweek.fixtures.map(toBoardFixture)

  const initialDateKey =
    typeof params.date === 'string' &&
    matchweek.dates.some((date) => date.key === params.date)
      ? params.date
      : undefined
  const initialLeague =
    typeof params.league === 'string' && LEAGUE_BY_SLUG[params.league]
      ? params.league
      : undefined

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] px-3 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="text-ink">
          <MatchdayBoard
            fixtures={boardFixtures}
            dates={matchweek.dates}
            leagues={matchweek.leagues}
            defaultDateKey={matchweek.defaultDateKey}
            initialDateKey={initialDateKey}
            initialLeague={initialLeague}
            generatedAt={matchweek.generatedAt}
            dataMode={matchweek.dataMode}
            dataNote={matchweek.dataNote}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
