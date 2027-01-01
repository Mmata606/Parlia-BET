'use client'

import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { NEWS_CATEGORY_LABELS, PNI_CATEGORIES, type NewsCategory, type VerificationStatus } from '@/lib/pni/types'
import { cn } from '@/lib/utils'

type AdminNewsPayload = {
  generatedAt: string
  expiresAt: string
  refreshIntervalMs: number
  dataMode: 'live' | 'cached' | 'stale' | 'unavailable'
  staleNote: string | null
  stats: {
    totalCollected: number
    exactDuplicatesRemoved: number
    nearDuplicatesClustered: number
    syndicatedCopiesFlagged: number
    articlesPublished: number
    missingTimestampCount: number
    archivedCount: number
    failedRequests: number
    confirmedEventsCount: number
    unverifiedEventsCount: number
    byCategory: Record<string, number>
    byRegion: Record<string, number>
    byVerification: Record<string, number>
  }
  sources: Array<{
    sourceId: string
    name: string
    publisher: string
    region: string
    tier: string
    kind: string
    viaGoogleNews: boolean
    enabled: boolean
    status: string
    lastSuccessAt: string | null
    lastErrorReason: string | null
    latencyMs: number | null
    itemsCollected: number
    consecutiveFailures: number
    policyNote: string
  }>
  unavailableDirectSources: Array<{
    publisher: string
    directUrl: string
    status: string
    reason: string
    fallbackSourceId: string | null
  }>
  saltAssessment: {
    saltTag: string
    verdict: string
    requiredForRuntime: boolean
    contractVersion: string
    summary: string
    capabilities: Array<{ capability: string; verdict: string; reason: string }>
  }
  predictionEventsCount: number
  articles: Array<{
    id: string
    title: string
    publisher: string
    region: string
    category: NewsCategory
    categoryLabel: string
    verificationStatus: VerificationStatus
    independentSourceCount: number
    isSyndicatedCopy: boolean
    publishedAt: string | null
    adminOverridden: boolean
  }>
}

function PillBadge({ status }: { status: string }) {
  const s = status.toLowerCase()
  const cls =
    s === 'ok' || s === 'confirmed' || s === 'live'
      ? 'bg-lime text-ink'
      : s === 'unavailable' || s === 'failed'
        ? 'bg-destructive text-destructive-foreground'
        : s === 'disabled'
          ? 'bg-secondary text-muted-foreground'
          : 'bg-amber/40 text-ink'
  return (
    <span className={cn('inline-flex rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.08em]', cls)}>
      {status}
    </span>
  )
}

export function PniAdminPanel({ token }: { token: string }) {
  const [data, setData] = useState<AdminNewsPayload | null>(null)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editCategory, setEditCategory] = useState<NewsCategory>('general')
  const [editVerification, setEditVerification] = useState<VerificationStatus>('reported')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/dev/news', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      if (!res.ok) {
        setMessage('Unable to load news diagnostics.')
        return
      }
      setData((await res.json()) as AdminNewsPayload)
    } catch {
      setMessage('Network error loading news admin data.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const handleForceRefresh = async () => {
    setRefreshing(true)
    setMessage('Refreshing all enabled news sources…')
    try {
      const res = await fetch('/api/dev/news', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const payload = (await res.json()) as {
        ok?: boolean
        articlesPublished?: number
        totalCollected?: number
        failedRequests?: number
      }
      if (!res.ok) {
        setMessage('Refresh failed.')
        return
      }
      setMessage(
        `Refreshed: ${payload.totalCollected ?? 0} collected → ${payload.articlesPublished ?? 0} published (${payload.failedRequests ?? 0} failed).`,
      )
      await load()
    } catch {
      setMessage('Error refreshing news sources.')
    } finally {
      setRefreshing(false)
    }
  }

  const handleToggleSource = async (sourceId: string, nextEnabled: boolean) => {
    setMessage('')
    try {
      const res = await fetch('/api/dev/news', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'toggle-source',
          sourceId,
          enabled: nextEnabled,
        }),
      })
      if (!res.ok) {
        setMessage('Failed to update source status.')
        return
      }
      setMessage(`${sourceId} ${nextEnabled ? 'enabled' : 'disabled'}. Refresh to update feed.`)
      await load()
    } catch {
      setMessage('Network error updating source.')
    }
  }

  const handleSaveOverride = async (articleId: string) => {
    try {
      const res = await fetch('/api/dev/news', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'override-article',
          articleId,
          category: editCategory,
          verificationStatus: editVerification,
        }),
      })
      if (!res.ok) {
        setMessage('Failed to save classification override.')
        return
      }
      setEditingId(null)
      setMessage('Article classification override saved.')
      await load()
    } catch {
      setMessage('Network error saving override.')
    }
  }

  return (
    <section className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Administrator only · ParliaBet News Intelligence (PNI)
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
            News Administration Centre
          </h2>
          {data ? (
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">
              mode={data.dataMode} · last refresh {data.generatedAt} · TTL {Math.round(data.refreshIntervalMs / 60000)}m
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleForceRefresh}
            disabled={refreshing}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-bold text-lime disabled:opacity-60"
          >
            <RefreshCw aria-hidden="true" className={cn('size-3.5', refreshing && 'animate-spin')} />
            {refreshing ? 'Refreshing…' : 'Refresh News'}
          </button>
        </div>
      </div>

      {message ? (
        <p role="status" className="mt-3 rounded-xl bg-secondary px-3 py-2 font-mono text-[11px] text-ink">
          {message}
        </p>
      ) : null}

      {loading && !data ? (
        <p className="mt-4 text-xs text-muted-foreground">Loading news intelligence telemetry…</p>
      ) : null}

      {data ? (
        <div className="mt-5 space-y-6">
          {/* Metrics strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['Collected', data.stats.totalCollected],
              ['Published', data.stats.articlesPublished],
              ['Exact dupes', data.stats.exactDuplicatesRemoved],
              ['Clustered', data.stats.nearDuplicatesClustered],
              ['Failed feeds', data.stats.failedRequests],
              ['Archived', data.stats.archivedCount],
              ['Confirmed evt', data.stats.confirmedEventsCount],
              ['Unverified', data.stats.unverifiedEventsCount],
              ['Missing dates', data.stats.missingTimestampCount],
              ['Syndicated', data.stats.syndicatedCopiesFlagged],
              ['SA / Africa', (data.stats.byRegion['south-africa'] ?? 0) + (data.stats.byRegion.africa ?? 0)],
              ['Intl articles', data.stats.byRegion.international ?? 0],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-xl border border-ink/10 bg-secondary/45 px-3 py-2.5">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                  {label}
                </p>
                <p className="mt-1 font-display text-lg font-extrabold text-ink">{val}</p>
              </div>
            ))}
          </div>

          {/* Classification breakdown */}
          <div>
            <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Classification distribution
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {PNI_CATEGORIES.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-secondary/50 px-2.5 py-1 text-[11px] font-semibold text-ink"
                >
                  <span>{NEWS_CATEGORY_LABELS[cat]}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {data.stats.byCategory[cat] ?? 0}
                  </span>
                </span>
              ))}
            </div>
          </div>

          {/* Active Sources Table */}
          <div className="overflow-x-auto">
            <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Active news providers ({data.sources.length})
            </h3>
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-ink/15 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-3">Provider</th>
                  <th className="px-2 py-2">Region / Tier</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2 text-right">Items</th>
                  <th className="px-2 py-2 text-right">Latency</th>
                  <th className="px-2 py-2">Last / Note</th>
                  <th className="py-2 pl-3 text-right">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {data.sources.map((src) => (
                  <tr key={src.sourceId}>
                    <td className="py-2 pr-3">
                      <p className="font-semibold text-ink">{src.name}</p>
                      <p className="font-mono text-[9px] text-muted-foreground">
                        {src.kind}{src.viaGoogleNews ? ' · indexed' : ' · direct'}
                      </p>
                    </td>
                    <td className="px-2 py-2 font-mono text-[10px] text-muted-foreground">
                      {src.region} / {src.tier}
                    </td>
                    <td className="px-2 py-2">
                      <PillBadge status={src.status} />
                    </td>
                    <td className="px-2 py-2 text-right font-mono">{src.itemsCollected}</td>
                    <td className="px-2 py-2 text-right font-mono text-muted-foreground">
                      {src.latencyMs !== null ? `${src.latencyMs}ms` : '—'}
                    </td>
                    <td className="px-2 py-2 max-w-[240px] truncate text-[11px] text-muted-foreground" title={src.lastErrorReason ?? src.policyNote}>
                      {src.lastErrorReason
                        ? `Err: ${src.lastErrorReason}`
                        : src.lastSuccessAt
                          ? `OK ${src.lastSuccessAt.slice(11, 19)}Z`
                          : src.policyNote}
                    </td>
                    <td className="py-2 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleSource(src.sourceId, !src.enabled)}
                        className={cn(
                          'rounded-full px-3 py-1 text-[10px] font-bold transition-colors',
                          src.enabled
                            ? 'border border-ink/15 bg-card text-ink hover:bg-secondary'
                            : 'bg-ink text-lime',
                        )}
                      >
                        {src.enabled ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Unavailable Direct RSS Reference */}
          <div className="rounded-2xl bg-secondary/50 p-4">
            <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Unavailable direct RSS endpoints (not bypassed)
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {data.unavailableDirectSources.map((u) => (
                <div key={u.publisher} className="rounded-xl border border-ink/10 bg-card p-3 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">{u.publisher}</span>
                    <span className="font-mono text-[9px] text-muted-foreground">{u.status}</span>
                  </div>
                  <p className="mt-1 text-muted-foreground">{u.reason}</p>
                  <p className="mt-0.5 font-mono text-[9px] text-moss">
                    Fallback: {u.fallbackSourceId ?? 'None'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Article Reclassification / Verification Override */}
          <div>
            <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Review &amp; correct article classification
            </h3>
            <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
              {data.articles.slice(0, 25).map((art) => {
                const isEditing = editingId === art.id
                return (
                  <div key={art.id} className="rounded-xl border border-ink/10 bg-card p-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink">{art.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[9px] text-muted-foreground">
                          <span>{art.publisher}</span>
                          <span>·</span>
                          <span>{art.categoryLabel}</span>
                          <span>·</span>
                          <PillBadge status={art.verificationStatus} />
                          {art.adminOverridden ? (
                            <span className="text-moss font-bold">Overridden</span>
                          ) : null}
                        </div>
                      </div>
                      {!isEditing ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(art.id)
                            setEditCategory(art.category)
                            setEditVerification(art.verificationStatus)
                          }}
                          className="shrink-0 rounded-full border border-ink/15 px-3 py-1 text-[10px] font-bold text-ink hover:bg-secondary"
                        >
                          Correct
                        </button>
                      ) : null}
                    </div>
                    {isEditing ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-2.5">
                        <select
                          aria-label="Article category"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as NewsCategory)}
                          className="h-8 rounded-lg border border-ink/20 bg-secondary/40 px-2 text-xs text-ink"
                        >
                          {PNI_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {NEWS_CATEGORY_LABELS[c]}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Verification status"
                          value={editVerification}
                          onChange={(e) => setEditVerification(e.target.value as VerificationStatus)}
                          className="h-8 rounded-lg border border-ink/20 bg-secondary/40 px-2 text-xs text-ink"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="reported">Reported</option>
                          <option value="rumour">Rumour</option>
                          <option value="unverified">Unverified</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleSaveOverride(art.id)}
                          className="h-8 rounded-full bg-ink px-3.5 text-[11px] font-bold text-lime"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="h-8 rounded-full border border-ink/15 px-3 text-[11px] font-bold text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>

          {/* SALT v2.0.0 PNI Assessment */}
          <div className="rounded-2xl border border-ink/10 bg-secondary/45 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-ink">
                SALT {data.saltAssessment.saltTag} News Qualification
              </p>
              <PillBadge status={data.saltAssessment.verdict} />
            </div>
            <p className="mt-1.5 text-muted-foreground">{data.saltAssessment.summary}</p>
          </div>
        </div>
      ) : null}
    </section>
  )
}
