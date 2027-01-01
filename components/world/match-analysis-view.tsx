import Link from 'next/link'
import { AlertTriangle, ChevronLeft, Clock, TrendingUp } from 'lucide-react'
import type { SplitPerformance, TeamPerformanceStats, WorldMatchAnalysis } from '@/lib/world/types'
import { cn } from '@/lib/utils'

function pctOrDash(val: number | null): string {
  return val === null ? 'N/A' : `${val}%`
}

function numOrDash(val: number | null): string {
  return val === null ? 'N/A' : String(val)
}

function SplitCard({ title, split }: { title: string; split: SplitPerformance }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-background/70 p-3">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {title} ({split.played})
      </p>
      {split.played === 0 ? (
        <p className="mt-1.5 text-xs text-muted-foreground">No recent matches in split</p>
      ) : (
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="font-mono text-sm font-bold text-ink">
              {split.wins}-{split.draws}-{split.losses}
            </p>
            <p className="text-[10px] text-muted-foreground">W-D-L</p>
          </div>
          <div>
            <p className="font-mono text-sm font-bold text-ink">
              {split.goalsFor}:{split.goalsAgainst}
            </p>
            <p className="text-[10px] text-muted-foreground">GF:GA</p>
          </div>
          <div>
            <p className="font-mono text-sm font-bold text-ink">{split.cleanSheets}</p>
            <p className="text-[10px] text-muted-foreground">CS</p>
          </div>
        </div>
      )}
    </div>
  )
}

function TeamStatsCard({ stats, label }: { stats: TeamPerformanceStats; label: string }) {
  return (
    <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {stats.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={stats.logo} alt={stats.teamName} width={36} height={36} className="size-9 shrink-0 object-contain" />
          ) : (
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary font-mono text-xs font-bold text-ink">
              {stats.abbreviation}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              {label}
            </p>
            <h3 className="truncate font-display text-lg font-extrabold text-ink">
              {stats.teamName}
            </h3>
          </div>
        </div>

        {stats.leaguePosition !== null ? (
          <div className="shrink-0 rounded-2xl bg-ink px-3 py-1.5 text-center text-paper">
            <p className="font-mono text-sm font-bold text-lime">#{stats.leaguePosition}</p>
            <p className="font-mono text-[9px] text-paper/70">{stats.leaguePoints ?? 0} pts</p>
          </div>
        ) : (
          <span className="rounded-full bg-secondary px-2.5 py-1 font-mono text-[9px] font-bold text-muted-foreground">
            No table pos
          </span>
        )}
      </div>

      {/* Key rate grid */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl bg-secondary/60 p-3 text-center">
          <p className="font-mono text-base font-bold text-ink">{numOrDash(stats.avgGoalsScored)}</p>
          <p className="text-[10px] text-muted-foreground">Avg scored</p>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-3 text-center">
          <p className="font-mono text-base font-bold text-ink">{numOrDash(stats.avgGoalsConceded)}</p>
          <p className="text-[10px] text-muted-foreground">Avg conceded</p>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-3 text-center">
          <p className="font-mono text-base font-bold text-ink">{pctOrDash(stats.bttsPct)}</p>
          <p className="text-[10px] text-muted-foreground">BTTS rate</p>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-3 text-center">
          <p className="font-mono text-base font-bold text-ink">{pctOrDash(stats.cleanSheetPct)}</p>
          <p className="text-[10px] text-muted-foreground">Clean sheets</p>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2 text-center font-mono text-xs">
        <div className="rounded-xl border border-ink/10 px-2 py-2">
          <span className="font-bold text-ink">{pctOrDash(stats.over15Pct)}</span>
          <span className="block text-[9px] text-muted-foreground">Over 1.5</span>
        </div>
        <div className="rounded-xl border border-ink/10 px-2 py-2">
          <span className="font-bold text-ink">{pctOrDash(stats.over25Pct)}</span>
          <span className="block text-[9px] text-muted-foreground">Over 2.5</span>
        </div>
        <div className="rounded-xl border border-ink/10 px-2 py-2">
          <span className="font-bold text-ink">{pctOrDash(stats.over35Pct)}</span>
          <span className="block text-[9px] text-muted-foreground">Over 3.5</span>
        </div>
      </div>

      {/* Home / Away splits */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <SplitCard title="Home" split={stats.homeSplit} />
        <SplitCard title="Away" split={stats.awaySplit} />
      </div>

      {/* Recent matches */}
      <div className="mt-4">
        <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          Recent form ({stats.sampleSize})
        </p>
        {stats.recentMatches.length === 0 ? (
          <p className="rounded-2xl bg-secondary/40 px-3 py-2.5 text-xs text-muted-foreground">
            {stats.dataNote ?? 'No recent matches available.'}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {stats.recentMatches.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-ink/8 bg-background/60 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      'grid size-5 shrink-0 place-items-center rounded-md font-mono text-[10px] font-bold',
                      m.result === 'W'
                        ? 'bg-lime text-ink'
                        : m.result === 'L'
                          ? 'bg-ink text-paper'
                          : 'bg-secondary text-ink',
                    )}
                  >
                    {m.result}
                  </span>
                  <span className="truncate font-semibold text-ink">
                    {m.isHome ? 'vs' : '@'} {m.opponentName}
                  </span>
                </div>
                <span className="shrink-0 font-mono font-bold tabular-nums text-ink">
                  {m.scoreLabel}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {stats.dataNote ? (
        <p className="mt-3 text-[11px] text-muted-foreground">{stats.dataNote}</p>
      ) : null}
    </section>
  )
}

export function MatchAnalysisView({ analysis }: { analysis: WorldMatchAnalysis }) {
  const { competition, stats, estimate } = analysis
  const { fixture, headToHead, matchStats, trends, unavailableFields } = stats

  return (
    <div className="space-y-5 pb-14">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link
          href="/competitions"
          prefetch={false}
          className="inline-flex items-center gap-1 font-semibold text-ink hover:text-moss"
        >
          <ChevronLeft aria-hidden="true" className="size-3.5" />
          Competitions
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/competitions/${encodeURIComponent(competition.id)}`}
          prefetch={false}
          className="font-semibold text-ink hover:text-moss"
        >
          {competition.shortName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink">
          {fixture.home.shortName} vs {fixture.away.shortName}
        </span>
      </nav>

      {/* Match Hero */}
      <section className="turf-stripes overflow-hidden rounded-[28px] bg-ink p-6 text-paper paper-shadow sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
          <span className="text-lime">
            {competition.continent} · {competition.country} · {competition.shortName}
          </span>
          <span className="inline-flex items-center gap-1.5 text-paper/65">
            <Clock aria-hidden="true" className="size-3" />
            {stats.freshness} · Updated {new Date(stats.updatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-3 items-center gap-3 text-center">
          <div className="flex flex-col items-center gap-2">
            {fixture.home.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fixture.home.logo} alt={fixture.home.name} width={56} height={56} className="size-12 object-contain sm:size-14" />
            ) : null}
            <p className="font-display text-base font-extrabold leading-tight sm:text-xl">
              {fixture.home.shortName}
            </p>
            {fixture.home.record ? (
              <span className="font-mono text-[10px] text-paper/60">{fixture.home.record}</span>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex rounded-full bg-lime px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
              {fixture.statusDetail}
            </span>
            <p className="font-display text-3xl font-extrabold tabular-nums sm:text-4xl">
              {fixture.homeScore !== null && fixture.awayScore !== null
                ? `${fixture.homeScore} – ${fixture.awayScore}`
                : 'VS'}
            </p>
            <p className="font-mono text-[10px] text-paper/60">
              {fixture.dateKey} · {fixture.kickoffLabel}
            </p>
          </div>

          <div className="flex flex-col items-center gap-2">
            {fixture.away.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fixture.away.logo} alt={fixture.away.name} width={56} height={56} className="size-12 object-contain sm:size-14" />
            ) : null}
            <p className="font-display text-base font-extrabold leading-tight sm:text-xl">
              {fixture.away.shortName}
            </p>
            {fixture.away.record ? (
              <span className="font-mono text-[10px] text-paper/60">{fixture.away.record}</span>
            ) : null}
          </div>
        </div>

        {fixture.venue ? (
          <p className="mt-5 text-center font-mono text-[11px] text-paper/60">
            {fixture.venue}{fixture.city ? `, ${fixture.city}` : ''}
          </p>
        ) : null}
      </section>

      {/* Statistical Probability Estimates */}
      <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-moss">
              Statistical probability estimates
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
              Match outlook
            </h2>
          </div>
          {estimate.available && estimate.uncertaintyBandPct !== null ? (
            <span className="rounded-full bg-secondary px-3 py-1 font-mono text-[10px] font-bold text-ink">
              Uncertainty ±{estimate.uncertaintyBandPct}% · {estimate.sampleQuality} sample
            </span>
          ) : null}
        </div>

        {!estimate.available ? (
          <div className="mt-4 rounded-2xl border border-ink/12 bg-secondary/45 p-4 text-sm text-ink">
            <p className="font-bold">Estimate unavailable</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {estimate.unavailableReason}
            </p>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-ink p-3.5 text-center text-paper">
                <p className="font-mono text-2xl font-bold text-lime">{estimate.homeWinPct}%</p>
                <p className="mt-0.5 truncate text-[11px] text-paper/75">{fixture.home.shortName}</p>
              </div>
              <div className="rounded-2xl bg-secondary p-3.5 text-center">
                <p className="font-mono text-2xl font-bold text-ink">{estimate.drawPct}%</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Draw</p>
              </div>
              <div className="rounded-2xl bg-ink p-3.5 text-center text-paper">
                <p className="font-mono text-2xl font-bold text-lime">{estimate.awayWinPct}%</p>
                <p className="mt-0.5 truncate text-[11px] text-paper/75">{fixture.away.shortName}</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              <div className="rounded-xl border border-ink/10 p-2.5 text-center">
                <p className="font-mono text-sm font-bold text-ink">
                  {estimate.expectedHomeGoals?.toFixed(2)} – {estimate.expectedAwayGoals?.toFixed(2)}
                </p>
                <p className="text-[10px] text-muted-foreground">Expected goals</p>
              </div>
              <div className="rounded-xl border border-ink/10 p-2.5 text-center">
                <p className="font-mono text-sm font-bold text-ink">{estimate.bttsPct}%</p>
                <p className="text-[10px] text-muted-foreground">BTTS</p>
              </div>
              <div className="rounded-xl border border-ink/10 p-2.5 text-center">
                <p className="font-mono text-sm font-bold text-ink">{estimate.over15Pct}%</p>
                <p className="text-[10px] text-muted-foreground">Over 1.5</p>
              </div>
              <div className="rounded-xl border border-ink/10 p-2.5 text-center">
                <p className="font-mono text-sm font-bold text-ink">{estimate.over25Pct}%</p>
                <p className="text-[10px] text-muted-foreground">Over 2.5</p>
              </div>
              <div className="rounded-xl border border-ink/10 p-2.5 text-center">
                <p className="font-mono text-sm font-bold text-ink">{estimate.over35Pct}%</p>
                <p className="text-[10px] text-muted-foreground">Over 3.5</p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {estimate.methodSummary}
            </p>
          </>
        )}
      </section>

      {/* Team performance comparison */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <TeamStatsCard stats={stats.homeStats} label="Home side" />
        <TeamStatsCard stats={stats.awayStats} label="Away side" />
      </div>

      {/* Head to Head & Match Trends */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-moss">
            Head-to-head history
          </p>
          <h2 className="mt-1 font-display text-xl font-extrabold text-ink">
            Previous meetings
          </h2>
          {!headToHead.available ? (
            <p className="mt-3 rounded-2xl bg-secondary/45 px-3.5 py-3 text-xs text-muted-foreground">
              {headToHead.unavailableReason}
            </p>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-secondary/60 p-2.5">
                  <p className="font-mono text-lg font-bold text-ink">{headToHead.homeTeamWins}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{fixture.home.shortName}</p>
                </div>
                <div className="rounded-2xl bg-secondary/60 p-2.5">
                  <p className="font-mono text-lg font-bold text-ink">{headToHead.draws}</p>
                  <p className="text-[10px] text-muted-foreground">Draws</p>
                </div>
                <div className="rounded-2xl bg-secondary/60 p-2.5">
                  <p className="font-mono text-lg font-bold text-ink">{headToHead.awayTeamWins}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{fixture.away.shortName}</p>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5">
                {headToHead.meetings.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-ink/8 bg-background/60 px-3 py-2 text-xs"
                  >
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {m.date.slice(0, 10)}
                    </span>
                    <span className="truncate font-semibold text-ink">
                      {m.homeName} vs {m.awayName}
                    </span>
                    <span className="shrink-0 font-mono font-bold tabular-nums text-ink">
                      {m.scoreLabel}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow">
          <div className="flex items-center gap-2">
            <TrendingUp aria-hidden="true" className="size-4 text-moss" />
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-moss">
              Match trends &amp; boxscore
            </p>
          </div>
          <h2 className="mt-1 font-display text-xl font-extrabold text-ink">
            Key patterns
          </h2>

          {trends.length === 0 ? (
            <p className="mt-3 rounded-2xl bg-secondary/45 px-3.5 py-3 text-xs text-muted-foreground">
              No strong repeat trends identified from the available recent sample.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink">
              {trends.map((t) => (
                <li key={t} className="rounded-xl bg-secondary/50 px-3 py-2">
                  {t}
                </li>
              ))}
            </ul>
          )}

          {matchStats.length > 0 ? (
            <div className="mt-4">
              <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Published match statistics
              </p>
              <div className="space-y-1.5">
                {matchStats.map((item) => (
                  <div
                    key={item.label}
                    className="grid grid-cols-3 items-center rounded-xl border border-ink/8 px-3 py-1.5 text-xs"
                  >
                    <span className="font-mono font-bold tabular-nums text-ink">{item.homeValue}</span>
                    <span className="text-center text-[11px] text-muted-foreground">{item.label}</span>
                    <span className="text-right font-mono font-bold tabular-nums text-ink">{item.awayValue}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {/* Transparent unavailable data disclosure */}
      {unavailableFields.length > 0 ? (
        <section className="rounded-3xl border border-ink/12 bg-secondary/40 p-4 text-xs text-ink sm:p-5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-moss" />
            <div>
              <p className="font-bold">Unavailable data for this fixture</p>
              <p className="mt-1 text-muted-foreground">
                The live feed did not return: {unavailableFields.join(' · ')}. Parliabet never invents missing football statistics.
              </p>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}
