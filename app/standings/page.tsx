import type { Metadata } from 'next'
import Link from 'next/link'
import { StandingsPanel } from '@/components/match/standings-panel'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { LEAGUES, LEAGUE_BY_SLUG } from '@/lib/leagues'
import { getLeagueStandings } from '@/lib/standings'
import { cn } from '@/lib/utils'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Standings — league tables with average player ratings',
  description:
    'Live league tables with points, goal difference, Parliabet average squad ratings, competition zones and home or away splits across Europe.',
}

type StandingsPageProps = {
  searchParams: Promise<{ league?: string; team?: string }>
}

export default async function StandingsPage({ searchParams }: StandingsPageProps) {
  const params = await searchParams
  const leagueSlug =
    typeof params.league === 'string' && LEAGUE_BY_SLUG[params.league]
      ? params.league
      : 'eng.1'
  const league = LEAGUE_BY_SLUG[leagueSlug]
  const teamId =
    typeof params.team === 'string' && /^\d+$/.test(params.team)
      ? params.team
      : undefined
  const standings = await getLeagueStandings(leagueSlug)

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] space-y-4 px-4 pt-4 pb-10 sm:px-6 lg:px-8 lg:pt-5">
        <section className="glass-lime-halo flex flex-wrap items-end justify-between gap-4 rounded-[26px] p-5 sm:p-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
              Standings
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-paper sm:text-4xl">
              {league.shortName} Table
            </h1>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-paper/65 sm:text-sm">
              Points, goal difference, competition zones, and Parliabet average squad ratings across seven divisions.
            </p>
          </div>
          <Link
            href="/card"
            prefetch={false}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-4 text-xs font-bold text-paper transition-colors hover:border-lime hover:text-lime"
          >
            Fixtures Board
          </Link>
        </section>

        <nav
          aria-label="Choose a league"
          className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5"
        >
          {LEAGUES.map((item) => {
            const active = item.slug === leagueSlug
            return (
              <Link
                key={item.slug}
                href={`/standings?league=${item.slug}`}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'whitespace-nowrap rounded-full border px-4 py-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                  active
                    ? 'glass-lime-slab border-transparent'
                    : 'border-white/12 bg-white/[0.05] text-paper/75 hover:border-lime/45 hover:text-paper',
                )}
              >
                {item.shortName}
              </Link>
            )
          })}
        </nav>

        <div className="text-ink">
          {standings ? (
            <StandingsPanel
              id="league-table"
              eyebrow="League table"
              standings={standings}
              highlightTeamIds={teamId ? [teamId] : []}
              highlightLabel="Selected team"
              description={`Every ${league.shortName} club with points, goal difference and the Parliabet average squad rating. Home and away splits come from each club's completed league fixtures.`}
            />
          ) : (
            <p className="glass-obsidian-card rounded-3xl p-6 text-sm leading-relaxed text-paper/75">
              The table feed did not come back for this league right now. Pick
              another competition above or refresh in a moment.
            </p>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
