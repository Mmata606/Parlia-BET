import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { FixtureRow } from '@/components/fixture-row'
import { FormDots } from '@/components/form-dots'
import { ClubHighlightsCarousel } from '@/components/immersive/page-carousels'
import { RatingBadge } from '@/components/rating-badge'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { TeamLogo } from '@/components/team-logo'
import { toBoardFixture } from '@/lib/board'
import { getMatchweek } from '@/lib/feed'
import { ordinal } from '@/lib/format'
import { LEAGUE_BY_SLUG } from '@/lib/leagues'
import { PlayerAvatar } from '@/components/players/player-avatar'
import { EntityNewsSection } from '@/components/pni/entity-news-section'
import { getClubCoach } from '@/lib/players/directory'
import { canonicalPlayerSlug, formatImageSourceLabel } from '@/lib/players/identity'
import { getPniNewsForTeam } from '@/lib/pni/engine'
import { getSquad } from '@/lib/squad'
import { getLeagueStandings } from '@/lib/standings'
import type { StandingSplit } from '@/lib/types'

export const revalidate = 120

type TeamPageProps = {
  params: Promise<{ league: string; id: string }>
}

export async function generateMetadata({
  params,
}: TeamPageProps): Promise<Metadata> {
  const { league, id } = await params
  if (!LEAGUE_BY_SLUG[league]) return { title: 'Team not found' }
  const standings = await getLeagueStandings(league)
  const row = standings?.rows.find((item) => item.teamId === id)
  if (!row) return { title: 'Team not found' }
  return {
    title: `${row.name} — standings, splits & card fixtures`,
    description: `${row.name} league record, home/away splits, average squad rating (ASR) and upcoming fixtures on the Parliabet card.`,
  }
}

function SplitCard({ title, split }: { title: string; split: StandingSplit | null }) {
  if (!split) {
    return (
      <div className="rounded-2xl border border-ink/10 bg-secondary/45 p-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {title}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          No completed split returned yet.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {title}
        </p>
        <span className="font-mono text-[11px] font-medium text-ink">
          {split.ppg.toFixed(2)} PPG
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-3xl font-extrabold leading-none tracking-[-0.04em] text-ink">
          {split.points}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          pts · {split.played} played
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-ink/10 pt-3 text-center">
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            W–D–L
          </dt>
          <dd className="mt-1 font-mono text-xs font-medium text-ink">
            {split.wins}–{split.draws}–{split.losses}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            GF / GA
          </dt>
          <dd className="mt-1 font-mono text-xs font-medium text-ink">
            {split.gf}/{split.ga}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            Diff
          </dt>
          <dd className="mt-1 font-mono text-xs font-medium text-ink">
            {split.gd > 0 ? `+${split.gd}` : split.gd}
          </dd>
        </div>
      </dl>
      {split.form ? (
        <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-3">
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            Recent form
          </span>
          <FormDots form={split.form} size="sm" />
        </div>
      ) : null}
    </div>
  )
}

export default async function TeamDetailPage({ params }: TeamPageProps) {
  const { league, id } = await params
  if (!LEAGUE_BY_SLUG[league]) notFound()

  const [standings, matchweek] = await Promise.all([
    getLeagueStandings(league),
    getMatchweek(),
  ])

  const row = standings?.rows.find((item) => item.teamId === id)
  if (!standings || !row) notFound()

  const [teamNews, coach, squad] = await Promise.all([
    getPniNewsForTeam(row.name, league, 6).catch(() => []),
    getClubCoach(row.name, league).catch(() => null),
    getSquad(league, id).catch(() => []),
  ])

  const teamFixtures = matchweek.fixtures
    .filter(
      (fixture) =>
        fixture.leagueSlug === league &&
        (fixture.home.id === id || fixture.away.id === id),
    )
    .map(toBoardFixture)

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
        <div className="space-y-5">
          <Link
            href={`/standings?league=${league}&team=${id}`}
            prefetch={false}
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-card px-4 py-2 text-xs font-bold text-ink transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Back to {standings.leagueName} table
          </Link>

          <section className="glass-panel-dark overflow-hidden rounded-[28px] p-6 text-paper sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-card p-2">
                  <TeamLogo src={row.logo} name={row.name} size="lg" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                    {standings.leagueName} · {standings.seasonLabel}
                  </p>
                  <h1 className="mt-1 font-display text-[clamp(1.9rem,4.5vw,3.3rem)] font-extrabold leading-[0.95] tracking-[-0.05em]">
                    {row.name}
                  </h1>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-paper/15 bg-paper/[0.06] px-4 py-3">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/55">
                    Avg squad rating
                  </p>
                  <p className="mt-1 text-xs text-paper/75">Parliabet ASR</p>
                </div>
                <RatingBadge rating={row.avgRating} />
              </div>
            </div>

            <dl className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-2xl border border-paper/12 bg-paper/[0.06] px-4 py-3.5">
                <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
                  Position
                </dt>
                <dd className="mt-2 font-display text-3xl font-extrabold leading-none tracking-[-0.04em] text-lime">
                  {ordinal(row.rank)}
                </dd>
              </div>
              <div className="rounded-2xl border border-paper/12 bg-paper/[0.06] px-4 py-3.5">
                <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
                  Points
                </dt>
                <dd className="mt-2 font-display text-3xl font-extrabold leading-none tracking-[-0.04em]">
                  {row.all.points}
                </dd>
              </div>
              <div className="rounded-2xl border border-paper/12 bg-paper/[0.06] px-4 py-3.5">
                <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
                  Record
                </dt>
                <dd className="mt-2 font-display text-2xl font-extrabold leading-none tracking-[-0.04em]">
                  {row.all.wins}–{row.all.draws}–{row.all.losses}
                </dd>
              </div>
              <div className="rounded-2xl border border-paper/12 bg-paper/[0.06] px-4 py-3.5">
                <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
                  Goal diff
                </dt>
                <dd className="mt-2 font-display text-3xl font-extrabold leading-none tracking-[-0.04em]">
                  {row.all.gd > 0 ? `+${row.all.gd}` : row.all.gd}
                </dd>
              </div>
            </dl>
          </section>

          <ClubHighlightsCarousel
            clubName={row.shortName}
            items={[
              {
                id: 'club-pos',
                label: 'League position',
                value: ordinal(row.rank),
                detail: `${standings.leagueName} · ${row.all.points} pts from ${row.all.played} played`,
              },
              {
                id: 'club-record',
                label: 'Overall record',
                value: `${row.all.wins}–${row.all.draws}–${row.all.losses}`,
                detail: `Goals ${row.all.gf} for / ${row.all.ga} against (${row.all.gd > 0 ? `+${row.all.gd}` : row.all.gd})`,
              },
              {
                id: 'club-rating',
                label: 'ParliaBet ASR',
                value: row.avgRating.toFixed(1),
                detail: 'Average squad rating from season performance',
              },
              ...(row.home
                ? [
                    {
                      id: 'club-home',
                      label: 'Home split',
                      value: `${row.home.ppg.toFixed(2)} PPG`,
                      detail: `${row.home.wins}W ${row.home.draws}D ${row.home.losses}L at home`,
                    },
                  ]
                : []),
              ...(row.away
                ? [
                    {
                      id: 'club-away',
                      label: 'Away split',
                      value: `${row.away.ppg.toFixed(2)} PPG`,
                      detail: `${row.away.wins}W ${row.away.draws}D ${row.away.losses}L away`,
                    },
                  ]
                : []),
            ]}
          />

          <section aria-labelledby="splits-title" className="space-y-3">
            <h2
              id="splits-title"
              className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
            >
              Season splits
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <SplitCard title="Overall" split={row.all} />
              <SplitCard title="Home" split={row.home} />
              <SplitCard title="Away" split={row.away} />
            </div>
          </section>

          <section
            aria-labelledby="team-fixtures-title"
            className="overflow-hidden rounded-3xl border border-ink/10 bg-card paper-shadow"
          >
            <div className="border-b border-ink/10 px-5 py-4 sm:px-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                On the card
              </p>
              <h2
                id="team-fixtures-title"
                className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink"
              >
                {row.shortName} fixtures
              </h2>
            </div>

            {teamFixtures.length > 0 ? (
              <div>
                {teamFixtures.map((fixture) => (
                  <FixtureRow key={fixture.id} fixture={fixture} showLeague />
                ))}
              </div>
            ) : (
              <div className="px-6 py-10 text-center">
                <p className="text-sm text-muted-foreground">
                  {row.shortName} has no fixture in the current matchday window.
                </p>
                <Link
                  href={`/card?league=${league}`}
                  prefetch={false}
                  className="mt-4 inline-flex h-10 items-center rounded-full bg-ink px-5 text-xs font-bold text-lime"
                >
                  Open {standings.leagueName} card
                </Link>
              </div>
            )}
          </section>

          {coach ? (
            <section className="glass-obsidian flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 text-paper sm:p-6">
              <div className="flex items-center gap-4">
                <PlayerAvatar name={coach.name} image={coach.image} size="lg" shape="rounded" />
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-lime">
                    Head Coach
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-extrabold text-paper">
                    {coach.name}
                  </h2>
                  <p className="mt-0.5 font-mono text-[10px] text-paper/55">
                    {formatImageSourceLabel(coach.image)}
                  </p>
                </div>
              </div>
              <Link
                href="/players"
                prefetch={false}
                className="inline-flex h-9 items-center rounded-xl border border-paper/15 bg-paper/[0.06] px-3.5 text-xs font-bold text-paper hover:border-lime/50 hover:text-lime"
              >
                Open Players Hub
              </Link>
            </section>
          ) : null}

          {squad.length > 0 ? (
            <section className="overflow-hidden rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    First-team roster
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
                    {row.shortName} squad ({squad.length})
                  </h2>
                </div>
                <Link
                  href="/players/compare"
                  prefetch={false}
                  className="text-xs font-bold text-ink underline underline-offset-2 hover:text-moss"
                >
                  Compare players
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {squad.slice(0, 18).map((p) => (
                  <Link
                    key={p.id}
                    href={`/players/${canonicalPlayerSlug(p.name, row.name)}`}
                    prefetch={false}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-secondary/45 px-3.5 py-2.5 text-xs transition-colors hover:bg-secondary"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{p.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        #{p.jersey || '—'} · {p.positionName}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-medium text-ink tabular-nums">
                      {p.rating != null ? p.rating.toFixed(1) : '—'}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <EntityNewsSection
            id="club-news"
            articles={teamNews}
            eyebrow="Club Intelligence"
            title={`${row.shortName} news & squad updates`}
            emptyText={`No verified club headlines matched ${row.name} in the latest news refresh. Check the Insider Wire for wider coverage.`}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
