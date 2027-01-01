import { NextResponse } from 'next/server'
import { verifyDevToken } from '@/lib/dev/auth'
import {
  getAdminConfig,
  getPniSnapshot,
  setArticleOverride,
  setSourceEnabled,
} from '@/lib/pni/engine'
import { PNI_SALT_ASSESSMENT } from '@/lib/pni/salt-assessment'
import { SOURCE_BY_ID, UNAVAILABLE_DIRECT_SOURCES } from '@/lib/pni/sources'
import {
  PNI_CATEGORIES,
  type NewsCategory,
  type VerificationStatus,
} from '@/lib/pni/types'

export const dynamic = 'force-dynamic'

const VALID_CATEGORIES = new Set<string>(PNI_CATEGORIES)
const VALID_VERIFICATIONS = new Set<string>(['confirmed', 'reported', 'rumour', 'unverified'])

export async function GET(request: Request) {
  if (!verifyDevToken(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const snapshot = await getPniSnapshot()
  const adminConfig = getAdminConfig()

  return NextResponse.json(
    {
      generatedAt: snapshot.generatedAt,
      expiresAt: snapshot.expiresAt,
      refreshIntervalMs: snapshot.refreshIntervalMs,
      dataMode: snapshot.dataMode,
      staleNote: snapshot.staleNote,
      stats: snapshot.stats,
      sources: snapshot.sources,
      unavailableDirectSources: UNAVAILABLE_DIRECT_SOURCES,
      adminConfig,
      saltAssessment: PNI_SALT_ASSESSMENT,
      predictionEventsCount: snapshot.predictionEvents.length,
      sampleEvents: snapshot.predictionEvents.slice(0, 20),
      articles: snapshot.articles.slice(0, 60).map((a) => ({
        id: a.id,
        title: a.title,
        publisher: a.publisher,
        region: a.region,
        category: a.category,
        categoryLabel: a.categoryLabel,
        verificationStatus: a.verificationStatus,
        independentSourceCount: a.independentSourceCount,
        isSyndicatedCopy: a.isSyndicatedCopy,
        publishedAt: a.publishedAt,
        adminOverridden: Boolean(a.adminOverridden),
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function POST(request: Request) {
  if (!verifyDevToken(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const snapshot = await getPniSnapshot({ forceRefresh: true })
  return NextResponse.json(
    {
      ok: true,
      generatedAt: snapshot.generatedAt,
      dataMode: snapshot.dataMode,
      articlesPublished: snapshot.stats.articlesPublished,
      totalCollected: snapshot.stats.totalCollected,
      failedRequests: snapshot.stats.failedRequests,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function PATCH(request: Request) {
  if (!verifyDevToken(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const payload = body as {
    action?: string
    sourceId?: string
    enabled?: boolean
    articleId?: string
    category?: string
    verificationStatus?: string
    note?: string
  }

  if (payload.action === 'toggle-source') {
    if (
      typeof payload.sourceId !== 'string' ||
      !SOURCE_BY_ID.has(payload.sourceId) ||
      typeof payload.enabled !== 'boolean'
    ) {
      return NextResponse.json({ error: 'Invalid sourceId or enabled value.' }, { status: 400 })
    }
    const ok = setSourceEnabled(payload.sourceId, payload.enabled)
    return NextResponse.json(
      { ok, sourceId: payload.sourceId, enabled: payload.enabled },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (payload.action === 'override-article') {
    if (typeof payload.articleId !== 'string' || !/^pni-[a-f0-9]{16}$/.test(payload.articleId)) {
      return NextResponse.json({ error: 'Invalid articleId.' }, { status: 400 })
    }
    const category =
      payload.category && VALID_CATEGORIES.has(payload.category)
        ? (payload.category as NewsCategory)
        : undefined
    const verificationStatus =
      payload.verificationStatus && VALID_VERIFICATIONS.has(payload.verificationStatus)
        ? (payload.verificationStatus as VerificationStatus)
        : undefined
    if (!category && !verificationStatus) {
      return NextResponse.json(
        { error: 'Provide a valid category or verificationStatus.' },
        { status: 400 },
      )
    }
    const record = setArticleOverride({
      articleId: payload.articleId,
      category,
      verificationStatus,
      note: typeof payload.note === 'string' ? payload.note : undefined,
    })
    return NextResponse.json(
      { ok: true, override: record },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  return NextResponse.json({ error: 'Unsupported admin action.' }, { status: 400 })
}
