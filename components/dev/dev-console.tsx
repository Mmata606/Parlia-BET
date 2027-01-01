'use client'

import { useCallback, useEffect, useState } from 'react'
import { Lock, LogOut, Play, RefreshCw } from 'lucide-react'
import { PerformanceDashboard } from '@/components/performance/performance-dashboard'
import { PniAdminPanel } from '@/components/dev/pni-admin-panel'
import type { SaltBenchmarkReport, WalkForwardReport } from '@/lib/ppi/types'
import { cn } from '@/lib/utils'

type SaltAdapterRow = {
  name: string
  status: 'PASS' | 'FAIL' | 'CONDITIONAL' | 'DEFER' | 'REJECT'
  durationMs: number
  matchesProcessed: number
  lastRun: string
  detail: string
}

type SaltRuntimeStatus = {
  lastRun: string
  saltInstalled: boolean
  installSource: string
  overallStatus: 'PASS' | 'DEGRADED' | 'FAIL'
  totalDurationMs: number
  matchesAvailable: number
  chronologicalSplit: {
    status: 'PASS' | 'FAIL'
    trainCount: number
    valCount: number
    testCount: number
    trainMaxDate: string
    valMinDate: string
    testMinDate: string
    leakageDetected: boolean
  }
  adapters: SaltAdapterRow[]
  deferredOrRejected: Array<{ name: string; status: string; reason: string }>
}

type DevHealthPayload = {
  checkedAt: string
  checkDurationMs: number
  cacheStatus: {
    hasCachedCard: boolean
    fixtureCount: number
    generatedAt: string | null
    dataMode: string | null
    lastCacheSource: string
  }
  healthChecks: {
    dataFetch: { status: string; detail: string; fixtureCount: number }
    predictionGeneration: { status: string; detail: string }
    ledgerSettlement: { status: string; detail: string; open: number; settled: number }
  }
  saltRuntime: SaltRuntimeStatus | null
  providerHealth?: {
    checkedAt: string
    providers: Array<{
      id: string
      name: string
      configured: boolean
      requiresKey: boolean
      baseUrl: string
      role: string
      seasonWindow: string
      lastSuccessAt: string | null
      lastErrorAt: string | null
      lastErrorReason: string | null
    }>
  }
  validationReport: {
    walkForward: WalkForwardReport
    saltQualification: SaltBenchmarkReport
  }
  modelRegistry: Array<{
    version: string
    label: string
    status: string
    summary: string
    rollbackTarget?: boolean
  }>
  saltPinnedRelease: {
    repository: string
    tag: string
    wheelFilename: string
    wheelSha256: string
    contractVersion: string
    bridgeApiVersion: number
  }
}

const AUDIT_FINDINGS = [
  {
    area: 'Double-counted strength (lib/engine/predict.ts)',
    finding: 'Legacy engine multiplied GoalStrength expected goals by Elo tilt even though both came from the same results.',
    impact: 'Overconfidence: ECE 0.1142 and log loss 1.1645 on 1,051 unseen matches.',
    fix: 'Uncoupled Dixon–Coles MLE, Bayesian Gamma–Poisson, Dynamic Elo 2.0, regularised logit and held-out calibration (ECE 0.0177, LL 1.0087).',
  },
  {
    area: 'Dixon–Coles negative-cell risk (lib/model.ts)',
    finding: 'scoreMatrix multiplied (0,1)/(1,0) cells by 1 + λ·ρ without verifying feasible ρ bound.',
    impact: 'Extreme goal expectations could produce negative cell probabilities.',
    fix: 'Feasible ρ clamping and Math.max(0, ·) cell guards added in lib/model.ts and lib/ppi/math.ts.',
  },
  {
    area: 'GoalStrength drift (lib/engine/goal-strength.ts)',
    finding: 'Linear multiplicative updates had no zero-sum re-centering or ridge shrinkage.',
    impact: 'Attack and defence ratings could drift over multi-season replays.',
    fix: 'DixonColesModel re-centers log-attack and log-defence to zero mean every 40 matches with L2 penalty.',
  },
  {
    area: 'Ledger look-ahead leakage (lib/ledger.ts)',
    finding: 'Rolling 6-day settled history fetched past fixtures with current post-match standings.',
    impact: 'Past settled ledger hit rates are not strictly leakage-free.',
    fix: 'Chronological zero-leakage walk-forward replay isolated in this Developer Console.',
  },
  {
    area: 'Synthetic neutral team fallback (lib/espn.ts)',
    finding: 'Missing table entries could fall back to synthetic neutral records.',
    impact: 'Could hide missing feed rows behind normal-looking probabilities.',
    fix: 'assessFixtureDataQuality() detects fallback inputs.',
  },
  {
    area: 'Canonical identifiers (lib/indicators.ts)',
    finding: 'Legacy indicator replay keyed teams by display name.',
    impact: 'Risk of split history if display names vary.',
    fix: 'Canonical league:team:id identifiers enforced across PPI pipeline.',
  },
]

const DATA_SOURCES = [
  {
    name: 'ESPN Public Soccer API',
    access: 'Free public HTTPS JSON (R0)',
    provides: 'Fixtures, live/final scores, standings, team schedules, rosters, match lineups',
    missing: 'Shot-based xG, injury probabilities, weather, travel distance, referee stats',
  },
  {
    name: 'Historical Snapshot (lib/data/historical-matches.json)',
    access: 'Local ESPN capture (R0)',
    provides: '3,503 completed league matches across 5 divisions (2024/25–2025/26)',
    missing: 'Shot-based xG and timestamped closing bookmaker odds',
  },
  {
    name: 'Google News RSS',
    access: 'Free public RSS (R0)',
    provides: 'Editorial headlines & talking points for The Wire',
    missing: 'Structured availability flags (never priced into model)',
  },
]

function StatusBadge({ status }: { status: string }) {
  const upper = status.toUpperCase()
  const style =
    upper === 'PASS'
      ? 'bg-lime text-ink'
      : upper === 'FAIL' || upper === 'REJECT'
        ? 'bg-destructive text-destructive-foreground'
        : upper === 'WARN' || upper === 'CONDITIONAL' || upper === 'DEFER' || upper === 'DEGRADED'
          ? 'bg-amber/40 text-ink'
          : 'bg-secondary text-ink'
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em]', style)}>
      {upper}
    </span>
  )
}

export function DevConsole() {
  const [setupRequired, setSetupRequired] = useState<boolean | null>(null)
  const [pin, setPin] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [token, setToken] = useState<string | null>(null)

  const [health, setHealth] = useState<DevHealthPayload | null>(null)
  const [loadingHealth, setLoadingHealth] = useState(false)
  const [runningSalt, setRunningSalt] = useState(false)
  const [actionMessage, setActionMessage] = useState('')

  useEffect(() => {
    fetch('/api/dev/auth', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { setupRequired?: boolean }) => {
        setSetupRequired(Boolean(data.setupRequired))
      })
      .catch(() => {
        setSetupRequired(false)
      })
  }, [])

  const loadHealth = useCallback(async (activeToken: string) => {
    setLoadingHealth(true)
    setActionMessage('')
    try {
      const res = await fetch('/api/dev/health', {
        headers: { Authorization: `Bearer ${activeToken}` },
        cache: 'no-store',
      })
      if (res.status === 401) {
        setToken(null)
        setHealth(null)
        setAuthError('Session expired. Please sign in again.')
        return
      }
      if (!res.ok) {
        setActionMessage('Unable to load health diagnostics.')
        return
      }
      const data = (await res.json()) as DevHealthPayload
      setHealth(data)
    } catch {
      setActionMessage('Network error loading diagnostics.')
    } finally {
      setLoadingHealth(false)
    }
  }, [])

  const handleSubmitAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)
    try {
      const res = await fetch('/api/dev/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: setupRequired ? 'claim' : 'login',
          pin,
        }),
      })
      const data = (await res.json()) as { token?: string; error?: string }
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.')
        return
      }
      setPin('')
      setSetupRequired(false)
      setToken(data.token)
      await loadHealth(data.token)
    } catch {
      setAuthError('Network error.')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleRunSalt = async () => {
    if (!token) return
    setRunningSalt(true)
    setActionMessage('Running SALT v2.0.0 adapter verification…')
    try {
      const res = await fetch('/api/dev/run-salt', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = (await res.json()) as { error?: string; overallStatus?: string; totalDurationMs?: number }
      if (!res.ok) {
        setActionMessage(data.error || 'SALT verification failed.')
        return
      }
      setActionMessage(`SALT check finished: ${data.overallStatus} (${data.totalDurationMs} ms).`)
      await loadHealth(token)
    } catch {
      setActionMessage('Error invoking SALT verifier.')
    } finally {
      setRunningSalt(false)
    }
  }

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-paper/15 bg-ink p-6 text-paper paper-shadow sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-lime text-ink">
              <Lock aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                Internal only
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-[-0.04em]">
                Developer Console
              </h1>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-paper/70">
            {setupRequired === null
              ? 'Checking console status…'
              : setupRequired
                ? 'First-run setup: choose a PIN or password (min 4 characters) to lock this developer console. Set DEV_CONSOLE_PIN in environment variables to override.'
                : 'Enter the developer PIN or password to inspect SALT runtime health, PPI validation, audit logs and system checks.'}
          </p>

          <form onSubmit={handleSubmitAuth} className="mt-5 space-y-3">
            <label htmlFor="dev-pin" className="sr-only">
              Developer PIN or password
            </label>
            <input
              id="dev-pin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder={setupRequired ? 'Create PIN / password' : 'Enter PIN / password'}
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-paper/20 bg-paper/10 px-4 text-sm text-paper placeholder:text-paper/45 focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/40"
            />
            {authError ? (
              <p role="alert" className="text-xs font-medium text-coral">
                {authError}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={authLoading || setupRequired === null || pin.trim().length < 4}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-lime text-sm font-extrabold text-ink transition-opacity disabled:opacity-50"
            >
              {authLoading
                ? 'Verifying…'
                : setupRequired
                  ? 'Set PIN & Unlock'
                  : 'Unlock Console'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-3xl bg-ink p-6 text-paper paper-shadow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              Private Developer Console · Never indexed
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em]">
              System Health, SALT &amp; PPI Audit
            </h1>
            {health ? (
              <p className="mt-1 font-mono text-[10px] text-paper/60">
                Checked {health.checkedAt} · {health.checkDurationMs} ms
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunSalt}
              disabled={runningSalt}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-lime px-4 text-xs font-bold text-ink disabled:opacity-60"
            >
              <Play aria-hidden="true" className="size-3.5" />
              {runningSalt ? 'Running SALT…' : 'Run SALT Verification'}
            </button>
            <button
              type="button"
              onClick={() => loadHealth(token)}
              disabled={loadingHealth}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-paper/20 px-4 text-xs font-bold text-paper hover:bg-paper/10 disabled:opacity-60"
            >
              <RefreshCw aria-hidden="true" className={cn('size-3.5', loadingHealth && 'animate-spin')} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setToken(null)
                setHealth(null)
              }}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-paper/20 px-4 text-xs font-bold text-paper hover:bg-paper/10"
            >
              <LogOut aria-hidden="true" className="size-3.5" />
              Lock
            </button>
          </div>
        </div>
        {actionMessage ? (
          <p role="status" className="mt-3 font-mono text-[11px] text-lime">
            {actionMessage}
          </p>
        ) : null}
      </div>

      {loadingHealth && !health ? (
        <div className="rounded-3xl border border-ink/10 bg-card p-10 text-center text-sm text-muted-foreground">
          Running live health checks…
        </div>
      ) : null}

      {health ? (
        <>
          {/* Core Health Checks */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-ink/10 bg-card p-4 paper-shadow">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">SALT Runtime</span>
                <StatusBadge status={health.saltRuntime?.overallStatus ?? 'CONDITIONAL'} />
              </div>
              <p className="mt-2 font-display text-lg font-extrabold text-ink">
                {health.saltRuntime?.saltInstalled ? 'Installed & active' : 'Native fallback'}
              </p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                {health.saltRuntime
                  ? `${health.saltRuntime.totalDurationMs} ms · ${health.saltRuntime.installSource}`
                  : 'Run verification to populate'}
              </p>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-card p-4 paper-shadow">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Data Fetch</span>
                <StatusBadge status={health.healthChecks.dataFetch.status} />
              </div>
              <p className="mt-2 font-display text-lg font-extrabold text-ink">
                {health.healthChecks.dataFetch.fixtureCount} fixtures
              </p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground break-all">
                {health.healthChecks.dataFetch.detail}
              </p>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-card p-4 paper-shadow">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Prediction Engine</span>
                <StatusBadge status={health.healthChecks.predictionGeneration.status} />
              </div>
              <p className="mt-2 font-display text-lg font-extrabold text-ink">
                Sanity check
              </p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground break-all">
                {health.healthChecks.predictionGeneration.detail}
              </p>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-card p-4 paper-shadow">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Ledger Settlement</span>
                <StatusBadge status={health.healthChecks.ledgerSettlement.status} />
              </div>
              <p className="mt-2 font-display text-lg font-extrabold text-ink">
                {health.healthChecks.ledgerSettlement.open} open / {health.healthChecks.ledgerSettlement.settled} settled
              </p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                cache: {health.cacheStatus.lastCacheSource} ({health.cacheStatus.fixtureCount} cached)
              </p>
            </div>
          </section>

          {/* Public Zero-Key Providers */}
          {health.providerHealth ? (
            <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    Public data layer (zero API keys)
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
                    Active Public Providers
                  </h2>
                </div>
                <StatusBadge status="PASS" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                ParliaBet runs solely on keyless public football feeds — ESPN Public Soccer API for live fixtures and standings, and OpenFootball public-domain JSON schedules for multi-season archive lookups.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-ink/15 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                      <th className="py-2 pr-3">Provider</th>
                      <th className="px-2 py-2">Access</th>
                      <th className="px-2 py-2">Season window</th>
                      <th className="px-2 py-2">Role</th>
                      <th className="py-2 pl-3">Last status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {health.providerHealth.providers.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 font-semibold text-ink">{p.name}</td>
                        <td className="px-2 py-2.5">
                          <StatusBadge status="PASS" />
                          <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                            no key needed
                          </span>
                        </td>
                        <td className="px-2 py-2.5 font-mono text-[10.5px] text-ink">
                          {p.seasonWindow}
                        </td>
                        <td className="px-2 py-2.5 text-muted-foreground">{p.role}</td>
                        <td className="py-2.5 pl-3 font-mono text-[10px] text-muted-foreground">
                          {p.lastErrorReason
                            ? `Err: ${p.lastErrorReason}`
                            : p.lastSuccessAt
                              ? `OK ${p.lastSuccessAt.slice(11, 19)}Z`
                              : 'Ready'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {/* SALT Adapters table */}
          <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Background adapter telemetry
                </p>
                <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
                  SALT v2.0.0 Adapters &amp; Zero-Leakage Split
                </h2>
              </div>
              {health.saltRuntime?.lastRun ? (
                <span className="font-mono text-[10px] text-muted-foreground">
                  Last run: {health.saltRuntime.lastRun}
                </span>
              ) : null}
            </div>

            {health.saltRuntime?.chronologicalSplit ? (
              <div className="mt-4 rounded-2xl bg-secondary/65 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-ink">Chronological zero-leakage split</span>
                  <StatusBadge status={health.saltRuntime.chronologicalSplit.status} />
                </div>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  train={health.saltRuntime.chronologicalSplit.trainCount} (≤ {health.saltRuntime.chronologicalSplit.trainMaxDate}) ·
                  val={health.saltRuntime.chronologicalSplit.valCount} (≥ {health.saltRuntime.chronologicalSplit.valMinDate}) ·
                  test={health.saltRuntime.chronologicalSplit.testCount} (≥ {health.saltRuntime.chronologicalSplit.testMinDate}) ·
                  leakage={String(health.saltRuntime.chronologicalSplit.leakageDetected)}
                </p>
              </div>
            ) : null}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-ink/15 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="py-2 pr-3">Adapter</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2 text-right">Runtime</th>
                    <th className="px-2 py-2 text-right">Matches</th>
                    <th className="py-2 pl-3">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {(health.saltRuntime?.adapters ?? []).map((row) => (
                    <tr key={row.name}>
                      <td className="py-2.5 pr-3 font-semibold text-ink">{row.name}</td>
                      <td className="px-2 py-2.5"><StatusBadge status={row.status} /></td>
                      <td className="px-2 py-2.5 text-right font-mono">{row.durationMs.toFixed(2)} ms</td>
                      <td className="px-2 py-2.5 text-right font-mono">{row.matchesProcessed.toLocaleString()}</td>
                      <td className="py-2.5 pl-3 text-muted-foreground">{row.detail}</td>
                    </tr>
                  ))}
                  {(health.saltRuntime?.deferredOrRejected ?? []).map((row) => (
                    <tr key={row.name} className="bg-secondary/30">
                      <td className="py-2.5 pr-3 font-semibold text-ink/80">{row.name}</td>
                      <td className="px-2 py-2.5"><StatusBadge status={row.status} /></td>
                      <td className="px-2 py-2.5 text-right font-mono text-muted-foreground">—</td>
                      <td className="px-2 py-2.5 text-right font-mono text-muted-foreground">—</td>
                      <td className="py-2.5 pl-3 text-muted-foreground">{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* News Administration Centre (PNI) */}
          <PniAdminPanel token={token} />

          {/* Full PPI Walk-Forward & SALT Qualification Dashboard */}
          <PerformanceDashboard
            walkForward={health.validationReport.walkForward}
            saltQualification={health.validationReport.saltQualification}
          />

          {/* Audit findings */}
          <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
              Verified weaknesses &amp; fixes
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {AUDIT_FINDINGS.map((item) => (
                <article key={item.area} className="rounded-2xl bg-secondary/60 p-4 text-xs leading-relaxed">
                  <h3 className="font-mono text-[11px] font-medium uppercase text-ink">{item.area}</h3>
                  <p className="mt-1.5 text-muted-foreground"><strong className="text-ink">Finding:</strong> {item.finding}</p>
                  <p className="mt-1 text-muted-foreground"><strong className="text-ink">Impact:</strong> {item.impact}</p>
                  <p className="mt-1 text-ink"><strong>Fix:</strong> {item.fix}</p>
                </article>
              ))}
            </div>
          </section>

          {/* Model Registry, SALT Pin, R0 Sources */}
          <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
              Model lineage, SALT pin &amp; R0 data inventory
            </h2>
            <div className="mt-4 space-y-2.5">
              {health.modelRegistry.map((rec) => (
                <div key={rec.version} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-ink/10 p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-ink">{rec.label} <span className="font-mono font-normal text-muted-foreground">{rec.version}</span></p>
                    <p className="mt-1 text-muted-foreground">{rec.summary}</p>
                  </div>
                  <StatusBadge status={rec.status} />
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-2xl bg-secondary/75 p-4 text-xs leading-relaxed text-muted-foreground">
              <strong className="text-ink">SALT Pin:</strong> {health.saltPinnedRelease.tag} · Contract {health.saltPinnedRelease.contractVersion} · SHA-256{' '}
              <span className="break-all font-mono text-[10px] text-ink">{health.saltPinnedRelease.wheelSha256}</span>
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-ink/15 font-mono text-[9px] uppercase text-muted-foreground">
                    <th className="py-2 pr-3">Source</th>
                    <th className="px-2 py-2">Access / Cost</th>
                    <th className="px-2 py-2">Signals</th>
                    <th className="py-2 pl-3">Missing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {DATA_SOURCES.map((s) => (
                    <tr key={s.name}>
                      <td className="py-2.5 pr-3 font-semibold text-ink">{s.name}</td>
                      <td className="px-2 py-2.5 text-muted-foreground">{s.access}</td>
                      <td className="px-2 py-2.5 text-ink">{s.provides}</td>
                      <td className="py-2.5 pl-3 text-muted-foreground">{s.missing}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  )
}
