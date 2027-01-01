import { pct } from '@/lib/format'
import type { EnrichedFixture } from '@/lib/types'
import { TeamLogo } from '../team-logo'

/**
 * Lightweight animated SVG football pitch showing the model's real expected-goals
 * balance and 1X2 probability split. Never invents lineups or live match events.
 */
export function MatchMomentumPitch({ fixture }: { fixture: EnrichedFixture }) {
  const { home, away, prediction } = fixture
  const homeXg = prediction.goals.homeXg
  const awayXg = prediction.goals.awayXg
  const totalXg = Math.max(0.1, homeXg + awayXg)
  const homeShare = Math.min(82, Math.max(18, Math.round((homeXg / totalXg) * 100)))
  const awayShare = 100 - homeShare

  return (
    <section
      aria-label="Expected goals pitch balance"
      className="glass-panel-dark overflow-hidden rounded-3xl p-5 text-paper sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
            Expected Goals Balance
          </p>
          <h2 className="mt-1 font-display text-xl font-extrabold tracking-[-0.03em] text-paper">
            Attacking pressure split
          </h2>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-paper/70">
          {homeXg.toFixed(2)} – {awayXg.toFixed(2)} xG
        </span>
      </div>

      {/* Football pitch graphic (pure SVG/CSS, GPU-composited) */}
      <div className="relative mt-4 overflow-hidden rounded-2xl border border-paper/15 bg-gradient-to-r from-[#0e3f2a] via-[#135137] to-[#0e3f2a] p-4 sm:p-5">
        <svg
          viewBox="0 0 600 180"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="10" y="10" width="580" height="160" fill="none" stroke="#f7f5ed" strokeWidth="1.5" />
          <line x1="300" y1="10" x2="300" y2="170" stroke="#f7f5ed" strokeWidth="1.5" />
          <circle cx="300" cy="90" r="36" fill="none" stroke="#f7f5ed" strokeWidth="1.5" />
          <circle cx="300" cy="90" r="3" fill="#f7f5ed" />
          <rect x="10" y="45" width="76" height="90" fill="none" stroke="#f7f5ed" strokeWidth="1.5" />
          <rect x="514" y="45" width="76" height="90" fill="none" stroke="#f7f5ed" strokeWidth="1.5" />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <TeamLogo src={home.logo} name={home.name} size="md" className="badge-depth shrink-0" />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-extrabold text-paper sm:text-base">
                {home.shortName}
              </p>
              <p className="font-mono text-xs tabular-nums text-lime">
                {homeXg.toFixed(2)} xG · {pct(prediction.homeWin)}
              </p>
            </div>
          </div>

          <div className="hidden rounded-xl border border-paper/20 bg-ink/50 px-3 py-1.5 text-center sm:block">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/65">Draw</p>
            <p className="font-mono text-xs font-bold tabular-nums text-paper">
              {pct(prediction.draw)}
            </p>
          </div>

          <div className="flex min-w-0 flex-row-reverse items-center gap-3 text-right">
            <TeamLogo src={away.logo} name={away.name} size="md" className="badge-depth shrink-0" />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-extrabold text-paper sm:text-base">
                {away.shortName}
              </p>
              <p className="font-mono text-xs tabular-nums text-paper/85">
                {awayXg.toFixed(2)} xG · {pct(prediction.awayWin)}
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-5">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-ink/50 p-0.5">
            <div
              className="h-full rounded-l-full bg-lime transition-transform duration-500 ease-out"
              style={{ width: `${homeShare}%` }}
            />
            <div
              className="h-full rounded-r-full bg-paper/75 transition-transform duration-500 ease-out"
              style={{ width: `${awayShare}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[10px] tabular-nums text-paper/70">
            <span>{homeShare}% expected share</span>
            <span className="sm:hidden">Draw {pct(prediction.draw)}</span>
            <span>{awayShare}% expected share</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-paper/65">
        Pre-match attacking share derived from ParliaBet expected goals ({prediction.goals.totalXg.toFixed(2)} total xG). Verified starting formations appear above whenever published by the feed.
      </p>
    </section>
  )
}
