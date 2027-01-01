import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, Clock, Table2 } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { WorldFixtureRow } from '@/components/world/world-fixture-row'
import { getWorldCompetition } from '@/lib/world/directory'
import { getCompetitionDetail } from '@/lib/world/fixtures'
import { cn } from '@/lib/utils'

export const revalidate = 180

type CompetitionPageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: CompetitionPageProps): Promise<Metadata> {
  const { slug } = await params
  const comp = getWorldCompetition(decodeURIComponent(slug))
  if (!comp) return { title: 'Competition not found' }
  return {
    title: `${comp.name} — fixtures, table & match analysis`,
    description: `${comp.continent} · ${comp.country} · ${comp.category}. Real matchday fixtures, standings (where published), and match analysis.`,
  }
}

export default async function CompetitionDetailPage({ params }: CompetitionPageProps) {
  const { slug } = await params
  const compSlug = decodeURIComponent(slug)
  const detail = await getCompetitionDetail(compSlug)
  if (!detail) notFound()

  const { competition, standings, standingsStatus, standingsNote, matchdays, updatedAt, freshness, notice } =
    detail

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-12 sm:px-6 lg:px-8 lg:pt-5">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-paper/55">
            <Link
              href="/competitions"
              prefetch={false}
              className="inline-flex items-center gap-1 font-semibold text-paper hover:text-lime"
            >
              <ChevronLeft aria-hidden="true" className="size-3.5" />
              Competitions
            </Link>
            <span aria-hidden="true">/</span>
            <span>{competition.continent}</span>
            <span aria-hidden="true">/</span>
            <span>{competition.country}</span>
            <span aria-hidden="true">/</span>
            <span className="text-paper/85">{competition.shortName}</span>
          </nav>

          <section className="glass-lime-halo mt-4 rounded-[28px] p-6 text-paper sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="text-lime">
                {competition.continent} · {competition.country} · {competition.category}
              </span>
              <span className="inline-flex items-center gap-1.5 text-paper/65">
                <Clock aria-hidden="true" className="size-3" />
                {freshness} · Updated {new Date(updatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <h1 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.5rem)] font-extrabold leading-[0.95] tracking-[-0.05em]">
              {competition.name}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  'rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em]',
                  competition.coverage === 'complete'
                    ? 'bg-lime text-ink'
                    : 'bg-paper/15 text-paper',
                )}
              >
                Coverage: {competition.coverage}
              </span>
              <span className="text-xs text-paper/70">{competition.coverageNote}</span>
            </div>
          </section>

          {notice ? (
            <div className="mt-5 rounded-2xl border border-ink/12 bg-secondary/50 px-4 py-3 text-xs text-ink">
              {notice}
            </div>
          ) : null}

          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Fixtures by matchday */}
            <section className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
                  Matchdays &amp; fixtures
                </h2>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                  {detail.fixturesCount} matches
                </span>
              </div>

              {matchdays.length === 0 ? (
                <div className="rounded-3xl border border-ink/10 bg-card p-6 text-sm text-muted-foreground paper-shadow">
                  No fixtures returned for the current matchday window. Check back closer to scheduled rounds.
                </div>
              ) : (
                matchdays.map((md) => (
                  <div
                    key={md.key}
                    className="rounded-3xl border border-ink/10 bg-card p-4 paper-shadow sm:p-5"
                  >
                    <h3 className="mb-3 font-display text-base font-extrabold text-ink">
                      {md.label}
                    </h3>
                    <div className="space-y-2.5">
                      {md.fixtures.map((fx) => (
                        <WorldFixtureRow key={fx.id} fixture={fx} />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Standings */}
            <aside className="lg:col-span-5">
              <div className="rounded-3xl border border-ink/10 bg-card p-4 paper-shadow sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Table2 aria-hidden="true" className="size-4 text-moss" />
                    <h2 className="font-display text-xl font-extrabold text-ink">
                      Standings
                    </h2>
                  </div>
                  <span className="font-mono text-[10px] uppercase text-muted-foreground">
                    {standingsStatus}
                  </span>
                </div>

                {standings.length === 0 ? (
                  <p className="mt-3 rounded-2xl bg-secondary/45 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                    {standingsNote}
                  </p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[340px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-ink/10 font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
                          <th className="py-2 pr-2">#</th>
                          <th className="py-2 pr-2">Team</th>
                          <th className="px-1.5 py-2 text-right">P</th>
                          <th className="px-1.5 py-2 text-right">GD</th>
                          <th className="py-2 pl-1.5 text-right">Pts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink/8">
                        {standings.map((row) => (
                          <tr key={row.teamId} className="hover:bg-secondary/40">
                            <td className="py-2 pr-2 font-mono font-bold tabular-nums text-muted-foreground">
                              {row.rank}
                            </td>
                            <td className="py-2 pr-2">
                              <div className="flex items-center gap-2">
                                {row.logo ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={row.logo}
                                    alt={row.teamName}
                                    width={18}
                                    height={18}
                                    loading="lazy"
                                    className="size-[18px] shrink-0 object-contain"
                                  />
                                ) : null}
                                <span className="truncate font-semibold text-ink">
                                  {row.shortName}
                                </span>
                              </div>
                            </td>
                            <td className="px-1.5 py-2 text-right font-mono tabular-nums text-muted-foreground">
                              {row.played}
                            </td>
                            <td className="px-1.5 py-2 text-right font-mono tabular-nums text-muted-foreground">
                              {row.gd > 0 ? `+${row.gd}` : row.gd}
                            </td>
                            <td className="py-2 pl-1.5 text-right font-mono font-bold tabular-nums text-ink">
                              {row.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
