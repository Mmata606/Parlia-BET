import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, GitCompareArrows } from 'lucide-react'
import { PlayerAvatar } from '@/components/players/player-avatar'
import { EntityNewsSection } from '@/components/pni/entity-news-section'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { TeamLogo } from '@/components/team-logo'
import { getMatchweek } from '@/lib/feed'
import { formatKickoff, formatShortDate } from '@/lib/format'
import { getPlayerProfile } from '@/lib/players/directory'
import { formatImageSourceLabel } from '@/lib/players/identity'
import { getPniNewsForTeam } from '@/lib/pni/engine'

export const revalidate = 3600

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const player = await getPlayerProfile(id)
  if (!player) return { title: 'Player not found' }
  return {
    title: `${player.name} — profile & verified photo`,
    description: `${player.name} (${player.clubName}) verified player profile, position, physical attributes, club fixtures, and related news.`,
  }
}

export default async function PlayerProfilePage({ params }: Props) {
  const { id } = await params
  const player = await getPlayerProfile(id)
  if (!player) notFound()

  const [matchweek, news] = await Promise.all([
    getMatchweek().catch(() => null),
    player.clubName && player.clubName !== 'Club sheet'
      ? getPniNewsForTeam(player.clubName, player.leagueSlug, 4).catch(() => [])
      : Promise.resolve([]),
  ])

  const upcomingFixtures = (matchweek?.fixtures ?? [])
    .filter(
      (f) =>
        f.home.name.toLowerCase().includes(player.clubName.toLowerCase()) ||
        f.away.name.toLowerCase().includes(player.clubName.toLowerCase()),
    )
    .slice(0, 4)

  const bioFields = [
    { label: 'Full name', value: player.name },
    { label: 'Nationality', value: player.nationality || 'Not returned by free feed' },
    { label: 'Age', value: player.age ? `${player.age}` : 'Not returned by free feed' },
    { label: 'Date of birth', value: player.dateOfBirth || 'Not returned by free feed' },
    { label: 'Birthplace', value: player.birthPlace || 'Not returned by free feed' },
    { label: 'Height', value: player.heightCm ? `${player.heightCm} cm` : 'Not returned by free feed' },
    { label: 'Preferred foot', value: player.preferredFoot || 'Not returned by free feed' },
    { label: 'Position', value: player.positionName || 'Not specified' },
    { label: 'Jersey number', value: player.jersey ? `#${player.jersey}` : 'Not returned by free feed' },
    { label: 'Injury status', value: player.injuryStatus || 'No active report in public feed' },
  ]

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/players"
            prefetch={false}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-paper/15 bg-paper/[0.06] px-3.5 text-xs font-bold text-paper hover:border-lime/50 hover:text-lime"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            All players
          </Link>
          <Link
            href="/players/compare"
            prefetch={false}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-lime px-3.5 text-xs font-extrabold text-ink"
          >
            <GitCompareArrows aria-hidden="true" className="size-3.5" />
            Compare player
          </Link>
        </div>

        {/* Hero Card */}
        <section className="glass-obsidian rounded-3xl p-5 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <PlayerAvatar
              name={player.name}
              image={player.image}
              size="hero"
              shape="rounded"
              priority
              className="border-paper/20"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-lime">
                <span>{player.leagueName}</span>
                {player.jersey ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">#{player.jersey}</span>
                  </>
                ) : null}
                {player.positionName ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{player.positionName}</span>
                  </>
                ) : null}
              </div>
              <h1 className="mt-1.5 font-display text-[clamp(2rem,5vw,3.4rem)] font-extrabold leading-[0.95] tracking-[-0.04em] text-paper">
                {player.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-paper/75">
                <span className="inline-flex items-center gap-2">
                  {player.clubLogo ? (
                    <TeamLogo src={player.clubLogo} name={player.clubName} size="sm" />
                  ) : null}
                  <span className="font-semibold text-paper">{player.clubName}</span>
                </span>
                {player.nationality ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{player.nationality}</span>
                  </>
                ) : null}
              </div>
              <p className="mt-3 font-mono text-[10px] text-paper/55">
                {formatImageSourceLabel(player.image)}
              </p>
              {player.description ? (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-paper/75">
                  {player.description}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {/* Bio & attributes grid */}
        <section className="glass-obsidian-card rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-paper">
            Verified player profile
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bioFields.map((field) => (
              <div
                key={field.label}
                className="rounded-2xl border border-paper/10 bg-black/25 px-4 py-3"
              >
                <dt className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-paper/50">
                  {field.label}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-paper tabular-nums">
                  {field.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* External IDs & honest data boundaries */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="glass-obsidian-card rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-paper">
              Cross-provider identity links
            </h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-paper/10 py-2">
                <dt className="text-paper/60">Canonical ParliaBet ID</dt>
                <dd className="font-mono text-lime">{player.id}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-paper/10 py-2">
                <dt className="text-paper/60">TheSportsDB ID</dt>
                <dd className="font-mono text-paper">{player.externalIds.theSportsDbId || 'Not matched'}</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-paper/60">Wikidata QID</dt>
                <dd className="font-mono text-paper">{player.externalIds.wikidataId || 'Not matched'}</dd>
              </div>
            </dl>
          </section>

          <section className="glass-obsidian-card rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-paper">
              Transfers &amp; season statistics
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-paper/70">
              {player.transferNote}
            </p>
            <p className="mt-2 text-xs text-paper/55">
              Live season match output (goals, assists, ratings) is pulled directly inside Match Centre lineups when the club appears on the active ESPN matchday feed.
            </p>
          </section>
        </div>

        {/* Upcoming Club Fixtures */}
        {upcomingFixtures.length > 0 ? (
          <section className="glass-obsidian-card rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-paper">
              Upcoming {player.clubName} fixtures
            </h2>
            <ul className="mt-3 divide-y divide-paper/10">
              {upcomingFixtures.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/match/${f.id}`}
                    prefetch={false}
                    className="flex items-center justify-between gap-3 py-3 text-sm hover:text-lime"
                  >
                    <span className="truncate font-semibold text-paper">
                      {f.home.shortName} v {f.away.shortName}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-paper/60 tabular-nums">
                      {formatShortDate(f.dateKey)} · {formatKickoff(f.date)} SAST
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Related News */}
        {news.length > 0 ? (
          <div className="rounded-3xl bg-card p-1 text-ink">
            <EntityNewsSection
              eyebrow="Club news"
              title={`Latest ${player.clubName} coverage`}
              emptyText={`No recent ${player.clubName} headlines matched right now.`}
              articles={news}
            />
          </div>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  )
}
