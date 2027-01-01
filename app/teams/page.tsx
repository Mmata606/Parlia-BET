import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Shield } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { TeamLogo } from '@/components/team-logo'
import { getMatchweek } from '@/lib/feed'

export const revalidate = 180

export const metadata: Metadata = {
  title: 'Teams — clubs across active competitions',
  description: 'Browse clubs across active international and South African leagues with direct links to standings, splits, squads, and news.',
}

export default async function TeamsPage() {
  const matchweek = await getMatchweek()
  const byTeam = new Map<
    string,
    { id: string; name: string; logo: string; leagueSlug: string; leagueShortName: string; rank: number; points: number }
  >()

  for (const fx of matchweek.fixtures) {
    for (const side of [fx.home, fx.away]) {
      const key = `${fx.leagueSlug}:${side.id}`
      if (!byTeam.has(key)) {
        byTeam.set(key, {
          id: side.id,
          name: side.name,
          logo: side.logo,
          leagueSlug: fx.leagueSlug,
          leagueShortName: fx.leagueShortName,
          rank: side.rank,
          points: side.points,
        })
      }
    }
  }

  const clubs = [...byTeam.values()].sort((a, b) =>
    a.leagueShortName.localeCompare(b.leagueShortName) || a.rank - b.rank,
  )

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            <Shield aria-hidden="true" className="size-3.5" />
            Clubs Directory
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            {clubs.length} active clubs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-paper/65">
            Select any club to open its standings splits, verified head coach, squad sheet, upcoming fixtures, and matched news headlines.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {clubs.map((club) => (
            <Link
              key={`${club.leagueSlug}:${club.id}`}
              href={`/team/${club.leagueSlug}/${club.id}`}
              prefetch={false}
              className="glass-obsidian-card group flex items-center justify-between gap-3 rounded-2xl p-4 transition-colors hover:border-lime/45"
            >
              <div className="flex min-w-0 items-center gap-3">
                <TeamLogo src={club.logo} name={club.name} size="md" />
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-extrabold text-paper group-hover:text-lime">
                    {club.name}
                  </p>
                  <p className="truncate text-[11px] text-paper/55">
                    {club.leagueShortName} · #{club.rank} · {club.points} pts
                  </p>
                </div>
              </div>
              <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-paper/35 group-hover:text-lime" />
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
