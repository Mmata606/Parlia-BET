import Link from 'next/link'
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import { formatUpdatedAt } from '@/lib/format'
import type { EnrichedFixture } from '@/lib/types'
import { cn } from '@/lib/utils'

export function ForecastDiagnostics({
  fixture,
  dataMode,
  generatedAt,
}: {
  fixture: EnrichedFixture
  dataMode: 'live' | 'snapshot'
  generatedAt?: string
}) {
  const minPlayed = Math.min(fixture.home.played, fixture.away.played)
  const strongSample = minPlayed >= 8 && dataMode === 'live'
  const limitedSample = minPlayed < 4 || dataMode === 'snapshot'
  const uncertaintyBand = Math.round(
    Math.min(12, Math.max(4, 14 / Math.sqrt(Math.max(1, minPlayed)))),
  )

  const label = strongSample ? 'Strong data' : limitedSample ? 'Stale / limited' : 'Good data'

  return (
    <section
      aria-labelledby="diagnostics-title"
      className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Read quality
          </p>
          <h2
            id="diagnostics-title"
            className="mt-1.5 font-display text-[22px] font-extrabold leading-none tracking-[-0.04em] text-ink"
          >
            Match data snapshot
          </h2>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.1em]',
            strongSample
              ? 'bg-lime text-ink'
              : limitedSample
                ? 'bg-amber/30 text-ink'
                : 'bg-secondary text-ink',
          )}
        >
          {strongSample ? (
            <CheckCircle2 aria-hidden="true" className="size-3" />
          ) : (
            <AlertTriangle aria-hidden="true" className="size-3" />
          )}
          {label}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-2xl bg-secondary/75 p-3">
          <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            Feed status
          </dt>
          <dd className="mt-1 font-mono text-[13px] font-medium text-ink">
            {dataMode === 'live' ? 'Live' : 'Stale / cached'}
          </dd>
          {generatedAt ? (
            <dd className="mt-0.5 text-[10px] text-muted-foreground">
              Updated {formatUpdatedAt(generatedAt)} SAST
            </dd>
          ) : null}
        </div>
        <div className="rounded-2xl bg-secondary/75 p-3">
          <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            Uncertainty
          </dt>
          <dd className="mt-1 font-mono text-[13px] font-medium text-ink">
            ±{uncertaintyBand}% range
          </dd>
          <dd className="mt-0.5 text-[10px] text-muted-foreground">
            {fixture.home.played} / {fixture.away.played} league games
          </dd>
        </div>
      </dl>

      <div className="mt-4 rounded-2xl border border-ink/10 p-3.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
          <Info aria-hidden="true" className="size-3.5 text-moss" />
          Good to know before kickoff
        </div>
        <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-muted-foreground">
          <li>• Late team news, injuries and weather are not priced in.</li>
          <li>• Always check confirmed starting XIs closer to kickoff.</li>
          <li>• Probabilities reflect historical scoring — never guarantees.</li>
        </ul>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Read how we price every fixture on our{' '}
        <Link href="/methodology" prefetch={false} className="font-semibold text-ink underline underline-offset-2 hover:text-moss">
          Methodology
        </Link>{' '}
        page. 18+ · Play responsibly.
      </p>
    </section>
  )
}
