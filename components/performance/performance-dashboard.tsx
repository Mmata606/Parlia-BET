'use client'

import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CheckCircle2, MinusCircle, ShieldCheck, XCircle } from 'lucide-react'
import type { SaltBenchmarkReport, WalkForwardReport } from '@/lib/ppi/types'
import { cn } from '@/lib/utils'

function signed(val: number, digits = 4): string {
  if (Math.abs(val) < 1e-6) return (0).toFixed(digits)
  return `${val > 0 ? '+' : '−'}${Math.abs(val).toFixed(digits)}`
}

function pct(val: number, digits = 1): string {
  return `${(val * 100).toFixed(digits)}%`
}

export function PerformanceDashboard({
  walkForward,
  saltQualification,
}: {
  walkForward: WalkForwardReport
  saltQualification: SaltBenchmarkReport
}) {
  const [leagueFilter, setLeagueFilter] = useState<string>('all')
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'correct' | 'wrong'>('all')

  const ensemble = walkForward.models.find((m) => m.modelId === 'ppi-ensemble') ?? walkForward.models[0]
  const legacy = walkForward.models.find((m) => m.modelId === 'pbl-legacy') ?? walkForward.models[walkForward.models.length - 1]
  const dc = walkForward.models.find((m) => m.modelId === 'ppi-dixon-coles')

  const calibrationChartData = useMemo(() => {
    return ensemble.calibrationBins.map((bin, idx) => {
      const legacyBin = legacy.calibrationBins[idx]
      return {
        label: bin.binLabel,
        ideal: Number(bin.meanPredicted.toFixed(3)),
        ensemble: bin.count > 0 ? Number(bin.observedFrequency.toFixed(3)) : null,
        legacy: legacyBin && legacyBin.count > 0 ? Number(legacyBin.observedFrequency.toFixed(3)) : null,
        count: bin.count,
      }
    })
  }, [ensemble, legacy])

  const leagueChartData = useMemo(() => {
    return ensemble.byLeague.map((row) => {
      const legRow = legacy.byLeague.find((l) => l.league === row.league)
      return {
        league: row.leagueName,
        ensembleLL: row.logLoss1x2,
        legacyLL: legRow?.logLoss1x2 ?? null,
        n: row.n,
      }
    })
  }, [ensemble, legacy])

  const sampleLeagues = useMemo(() => {
    return [...new Set(walkForward.sampleTestForecasts.map((f) => f.league))].sort()
  }, [walkForward.sampleTestForecasts])

  const filteredSamples = useMemo(() => {
    return walkForward.sampleTestForecasts.filter((item) => {
      if (leagueFilter !== 'all' && item.league !== leagueFilter) return false
      if (outcomeFilter === 'correct' && !item.correct) return false
      if (outcomeFilter === 'wrong' && item.correct) return false
      return true
    })
  }, [walkForward.sampleTestForecasts, leagueFilter, outcomeFilter])

  const splitColors: Record<string, string> = {
    train: 'bg-ink text-paper',
    validation: 'bg-moss text-paper',
    calibration: 'bg-amber text-ink',
    test: 'bg-lime text-ink',
  }

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Walk-forward split timeline */}
      <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Chronological split
            </p>
            <h2 className="mt-1.5 font-display text-[24px] font-extrabold leading-none tracking-[-0.045em] text-ink">
              Zero future-data leakage pipeline
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
            {walkForward.totalValidMatches.toLocaleString()} matches · {walkForward.totalRuntimeMs.toFixed(0)} ms runtime
          </span>
        </div>

        <div className="mt-5 flex h-10 overflow-hidden rounded-2xl border border-ink/10">
          {walkForward.splits.map((s) => (
            <div
              key={s.name}
              style={{ width: `${Math.max(8, s.share * 100)}%` }}
              className={cn(
                'flex items-center justify-center px-2 font-mono text-[10px] font-medium uppercase tracking-[0.08em]',
                splitColors[s.name],
              )}
              title={`${s.name}: ${s.count} matches (${s.startDate} → ${s.endDate})`}
            >
              <span className="truncate">
                {s.name} {Math.round(s.share * 100)}%
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {walkForward.splits.map((s) => (
            <div key={s.name} className="rounded-2xl bg-secondary/70 p-3.5">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                {s.name}
              </p>
              <p className="mt-1 font-display text-xl font-extrabold leading-none tracking-[-0.04em] text-ink">
                {s.count.toLocaleString()}
              </p>
              <p className="mt-1.5 font-mono text-[9px] text-muted-foreground">
                {s.startDate} → {s.endDate}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Model comparison leaderboard */}
      <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Unseen test leaderboard
            </p>
            <h2 className="mt-1.5 font-display text-[24px] font-extrabold leading-none tracking-[-0.045em] text-ink">
              Before-and-after model evaluation
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
            Lower LL / Brier / ECE is better · T={walkForward.temperature.toFixed(2)}
          </span>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="py-2.5 pr-3">Model</th>
                <th className="px-2 py-2.5 text-right">Log Loss</th>
                <th className="px-2 py-2.5 text-right">Δ vs Legacy</th>
                <th className="px-2 py-2.5 text-right">Brier</th>
                <th className="px-2 py-2.5 text-right">Acc (1X2)</th>
                <th className="px-2 py-2.5 text-right">ECE</th>
                <th className="px-2 py-2.5 text-right">O2.5 LL</th>
                <th className="px-2 py-2.5 text-right">BTTS LL</th>
                <th className="py-2.5 pl-3 text-right">Gate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {walkForward.models.map((m) => {
                const isBest = m.modelId === walkForward.bestModelId
                const isLegacy = m.modelId === walkForward.legacyBaselineId
                return (
                  <tr
                    key={m.modelId}
                    className={cn(
                      'transition-colors hover:bg-secondary/45',
                      isBest && 'bg-lime/20',
                    )}
                  >
                    <td className="py-3 pr-3">
                      <p className="font-display text-[15px] font-bold leading-tight text-ink">
                        {m.label}
                      </p>
                      <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
                        {m.version} · {m.family}
                      </p>
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-[13px] font-medium text-ink">
                      {m.metrics.logLoss1x2.toFixed(4)}
                    </td>
                    <td
                      className={cn(
                        'px-2 py-3 text-right font-mono text-[12px]',
                        isLegacy
                          ? 'text-muted-foreground'
                          : m.deltaVsLegacyLogLoss < 0
                            ? 'font-medium text-pitch'
                            : 'text-destructive',
                      )}
                    >
                      {isLegacy ? 'baseline' : signed(m.deltaVsLegacyLogLoss)}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-[13px] text-ink">
                      {m.metrics.brier1x2.toFixed(4)}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-[13px] text-ink">
                      {pct(m.metrics.accuracy1x2)}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-[13px] text-ink">
                      {m.metrics.ece1x2.toFixed(4)}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-[12px] text-muted-foreground">
                      {m.metrics.logLossOver25.toFixed(4)}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-[12px] text-muted-foreground">
                      {m.metrics.logLossBtts.toFixed(4)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.08em]',
                          isBest
                            ? 'bg-ink text-lime'
                            : isLegacy
                              ? 'bg-secondary text-muted-foreground'
                              : m.promoted
                                ? 'bg-lime/70 text-ink'
                                : 'bg-destructive/15 text-ink',
                        )}
                      >
                        {isBest ? 'Active' : isLegacy ? 'Ref' : m.promoted ? 'Pass' : 'Hold'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Note: All binary totals &amp; BTTS comparisons use the exact same ESPN dataset without shot-based xG.
          The historical frequency baseline remains strong on Over 2.5 ({walkForward.models.find((m) => m.modelId === 'baseline-freq')?.metrics.logLossOver25.toFixed(4)}) and BTTS ({walkForward.models.find((m) => m.modelId === 'baseline-freq')?.metrics.logLossBtts.toFixed(4)}), which is reported transparently rather than hidden.
          Dixon–Coles MLE achieved the highest raw 1X2 hit rate ({dc ? pct(dc.metrics.accuracy1x2) : '—'}), while the calibrated ensemble achieved the best proper log loss ({ensemble.metrics.logLoss1x2.toFixed(4)}).
        </p>
      </section>

      {/* Calibration & per-league charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Calibration curve (1X2)
          </p>
          <h2 className="mt-1.5 font-display text-[22px] font-extrabold leading-none tracking-[-0.04em] text-ink">
            Predicted probability vs observed rate
          </h2>
          <p className="mt-2 text-xs text-muted-foreground">
            PPI Ensemble ECE {ensemble.metrics.ece1x2.toFixed(4)} vs Legacy PBL ECE {legacy.metrics.ece1x2.toFixed(4)} (closer to dashed diagonal is better).
          </p>
          <div className="mt-4 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={calibrationChartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d5ddca" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#58695e' }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: '#58695e' }} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
                <Tooltip
                  formatter={(value) => (typeof value === 'number' ? pct(value) : '—')}
                  contentStyle={{ backgroundColor: '#fbfcf6', borderColor: '#d5ddca', borderRadius: 12, fontSize: 12 }}
                />
                <Line type="monotone" dataKey="ideal" name="Perfect calibration" stroke="#58695e" strokeDasharray="4 4" dot={false} strokeWidth={1.5} />
                <Line type="monotone" dataKey="legacy" name="Legacy PBL 2.4" stroke="#f25a36" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line type="monotone" dataKey="ensemble" name="PPI 3.0 Ensemble" stroke="#12241b" strokeWidth={2.5} dot={{ r: 4, fill: '#c9f24f', stroke: '#12241b', strokeWidth: 1.5 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Per-league breakdown
          </p>
          <h2 className="mt-1.5 font-display text-[22px] font-extrabold leading-none tracking-[-0.04em] text-ink">
            Unseen log loss by competition
          </h2>
          <p className="mt-2 text-xs text-muted-foreground">
            Evaluated across {ensemble.byLeague.length} European divisions on the held-out 2025/26 test window.
          </p>
          <div className="mt-4 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leagueChartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d5ddca" />
                <XAxis dataKey="league" tick={{ fontSize: 10, fill: '#58695e' }} />
                <YAxis domain={[0.8, 1.3]} tick={{ fontSize: 10, fill: '#58695e' }} />
                <ReferenceLine y={1.0986} stroke="#58695e" strokeDasharray="3 3" />
                <Tooltip
                  formatter={(value) => (typeof value === 'number' ? value.toFixed(4) : '—')}
                  contentStyle={{ backgroundColor: '#fbfcf6', borderColor: '#d5ddca', borderRadius: 12, fontSize: 12 }}
                />
                <Bar dataKey="legacyLL" name="Legacy PBL 2.4" fill="#f25a36" radius={[6, 6, 0, 0]} />
                <Bar dataKey="ensembleLL" name="PPI 3.0 Ensemble" fill="#12241b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Ensemble weights & drift monitor */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:col-span-7">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Ensemble composition
          </p>
          <h2 className="mt-1.5 font-display text-[22px] font-extrabold leading-none tracking-[-0.04em] text-ink">
            Validation-learned weights
          </h2>
          <div className="mt-4 space-y-3">
            {walkForward.ensembleWeights.map((ew) => (
              <div key={ew.modelId}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">{ew.label}</span>
                  <span className="font-mono text-muted-foreground">
                    {pct(ew.weight)} · val LL {ew.rawValidationLogLoss.toFixed(4)}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-ink" style={{ width: `${Math.round(ew.weight * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 lg:col-span-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Model drift monitor
          </p>
          <h2 className="mt-1.5 font-display text-[22px] font-extrabold leading-none tracking-[-0.04em] text-ink">
            Recent window check
          </h2>
          <div className="mt-4 rounded-2xl bg-secondary/75 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                {walkForward.driftCheck.status}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                Ratio {walkForward.driftCheck.ratio.toFixed(3)}×
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink">
              {walkForward.driftCheck.note}
            </p>
            <p className="mt-2 font-mono text-[10px] text-muted-foreground">
              Last {walkForward.driftCheck.recentWindowN} unseen matches: {walkForward.driftCheck.recentLogLoss.toFixed(4)} vs ref {walkForward.driftCheck.referenceLogLoss.toFixed(4)}
            </p>
          </div>
        </section>
      </div>

      {/* SALT v2.0.0 qualification & benchmark */}
      <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Infrastructure qualification · {saltQualification.releaseTag}
            </p>
            <h2 className="mt-1.5 font-display text-[24px] font-extrabold leading-none tracking-[-0.045em] text-ink">
              SALT v2.0.0 benchmark &amp; verdict
            </h2>
          </div>
          <span className="rounded-full bg-ink px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-lime">
            Conditional offline adapter
          </span>
        </div>

        <p className="mt-3 max-w-4xl text-sm leading-relaxed text-muted-foreground">
          {saltQualification.summary}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl bg-secondary/75 p-3.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Import throughput</p>
            <p className="mt-1.5 font-display text-lg font-extrabold leading-none text-ink">
              {(saltQualification.saltMeasurements.importThroughputRowsPerSec / 1000).toFixed(1)}k / s
            </p>
            <p className="mt-1 font-mono text-[9px] text-muted-foreground">
              Native TS: {(saltQualification.nativeNodeMeasurements.importThroughputRowsPerSec / 1000000).toFixed(2)}M / s
            </p>
          </div>
          <div className="rounded-2xl bg-secondary/75 p-3.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Summary cache</p>
            <p className="mt-1.5 font-display text-lg font-extrabold leading-none text-ink">
              {saltQualification.saltMeasurements.summarizeCachedMs.toFixed(2)} ms
            </p>
            <p className="mt-1 font-mono text-[9px] text-muted-foreground">
              Cold: {saltQualification.saltMeasurements.summarizeColdMs.toFixed(2)} ms
            </p>
          </div>
          <div className="rounded-2xl bg-secondary/75 p-3.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Bridge startup</p>
            <p className="mt-1.5 font-display text-lg font-extrabold leading-none text-ink">
              {saltQualification.saltMeasurements.bridgeStartupMs.toFixed(0)} ms
            </p>
            <p className="mt-1 font-mono text-[9px] text-muted-foreground">
              Peak RSS: {saltQualification.saltMeasurements.peakRssMb.toFixed(1)} MB
            </p>
          </div>
          <div className="rounded-2xl bg-secondary/75 p-3.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">License field</p>
            <p className="mt-1.5 font-display text-lg font-extrabold leading-none text-ink">
              Null
            </p>
            <p className="mt-1 font-mono text-[9px] text-muted-foreground">
              No source vendored
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-ink/10 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="py-2 pr-3">Module</th>
                <th className="px-2 py-2">Scope</th>
                <th className="px-2 py-2">Verdict</th>
                <th className="py-2 pl-3">Evidence-based rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {saltQualification.modules.map((mod) => (
                <tr key={mod.module} className="hover:bg-secondary/40">
                  <td className="py-2.5 pr-3 font-semibold text-ink">{mod.module}</td>
                  <td className="px-2 py-2.5 font-mono text-[10px] text-muted-foreground">{mod.applicableToParliaBet}</td>
                  <td className="px-2 py-2.5">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase',
                        mod.verdict === 'conditional-adapter'
                          ? 'bg-lime/80 text-ink'
                          : mod.verdict === 'defer'
                            ? 'bg-amber/35 text-ink'
                            : 'bg-secondary text-muted-foreground',
                      )}
                    >
                      {mod.verdict === 'conditional-adapter' ? (
                        <CheckCircle2 aria-hidden="true" className="size-3" />
                      ) : mod.verdict === 'defer' ? (
                        <MinusCircle aria-hidden="true" className="size-3" />
                      ) : (
                        <XCircle aria-hidden="true" className="size-3" />
                      )}
                      {mod.verdict}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 leading-relaxed text-muted-foreground">{mod.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Verified chronological sample of unseen predictions */}
      <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Historical verification · not cherry-picked
            </p>
            <h2 className="mt-1.5 font-display text-[22px] font-extrabold leading-none tracking-[-0.04em] text-ink">
              Most recent 40 unseen test forecasts
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter sample league"
              value={leagueFilter}
              onChange={(e) => setLeagueFilter(e.target.value)}
              className="h-9 rounded-full border border-ink/15 bg-card px-3 text-xs font-semibold text-ink"
            >
              <option value="all">All leagues</option>
              {sampleLeagues.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <select
              aria-label="Filter sample outcome"
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value as 'all' | 'correct' | 'wrong')}
              className="h-9 rounded-full border border-ink/15 bg-card px-3 text-xs font-semibold text-ink"
            >
              <option value="all">All outcomes</option>
              <option value="correct">Top pick hit</option>
              <option value="wrong">Top pick missed</option>
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-ink/10 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="py-2 pr-3">Date</th>
                <th className="px-2 py-2">Fixture</th>
                <th className="px-2 py-2 text-center">Score</th>
                <th className="px-2 py-2 text-right">1 / X / 2</th>
                <th className="px-2 py-2 text-right">λ (H–A)</th>
                <th className="px-2 py-2 text-right">LL</th>
                <th className="py-2 pl-3 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {filteredSamples.map((f) => (
                <tr key={f.id} className="hover:bg-secondary/40">
                  <td className="py-2.5 pr-3 font-mono text-[10px] text-muted-foreground">{f.dateKey}</td>
                  <td className="px-2 py-2.5">
                    <span className="font-semibold text-ink">{f.homeTeam} vs {f.awayTeam}</span>
                    <span className="ml-2 font-mono text-[9px] uppercase text-muted-foreground">{f.league}</span>
                  </td>
                  <td className="px-2 py-2.5 text-center font-mono font-medium text-ink">
                    {f.homeGoals}–{f.awayGoals}
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono text-[11px] text-muted-foreground">
                    {pct(f.probs.home, 0)} / {pct(f.probs.draw, 0)} / {pct(f.probs.away, 0)}
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono text-[11px] text-muted-foreground">
                    {f.lambdaHome.toFixed(2)}–{f.lambdaAway.toFixed(2)}
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono text-[11px] text-ink">
                    {f.logLoss.toFixed(3)}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <span
                      className={cn(
                        'inline-flex rounded-full px-2 py-0.5 font-mono text-[9px] uppercase',
                        f.correct ? 'bg-lime text-ink' : 'bg-destructive/15 text-ink',
                      )}
                    >
                      {f.correct ? 'Hit' : 'Miss'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
