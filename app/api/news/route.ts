import { NextRequest, NextResponse } from 'next/server'
import { filterPniArticles, getPniArchive, getPniSnapshot } from '@/lib/pni/engine'
import { PNI_CATEGORIES, type NewsCategory, type SourceRegion, type VerificationStatus } from '@/lib/pni/types'

export const dynamic = 'force-dynamic'

const VALID_CATEGORIES = new Set<string>(['all', ...PNI_CATEGORIES])
const VALID_REGIONS = new Set<string>(['all', 'international', 'south-africa', 'africa'])
const VALID_VERIFICATIONS = new Set<string>(['all', 'confirmed', 'reported', 'rumour', 'unverified'])

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams
  const mode = sp.get('mode')

  if (mode === 'archive') {
    const category = sp.get('category') ?? 'all'
    const query = sp.get('q') ?? ''
    const limit = Math.min(Math.max(1, Number(sp.get('limit') ?? 60) || 60), 150)
    const items = getPniArchive({
      limit,
      category: VALID_CATEGORIES.has(category) ? category : 'all',
      query: query.slice(0, 120),
    })
    return NextResponse.json(
      { mode: 'archive', count: items.length, items },
      { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' } },
    )
  }

  const snapshot = await getPniSnapshot()
  const rawCategory = sp.get('category') ?? 'all'
  const rawRegion = sp.get('region') ?? 'all'
  const rawVerification = sp.get('verification') ?? 'all'
  const limit = Math.min(Math.max(1, Number(sp.get('limit') ?? 60) || 60), 120)
  const offset = Math.max(0, Number(sp.get('offset') ?? 0) || 0)

  const articles = filterPniArticles(snapshot.articles, {
    category: VALID_CATEGORIES.has(rawCategory) ? (rawCategory as NewsCategory | 'all') : 'all',
    region: VALID_REGIONS.has(rawRegion) ? (rawRegion as SourceRegion | 'all') : 'all',
    verification: VALID_VERIFICATIONS.has(rawVerification)
      ? (rawVerification as VerificationStatus | 'all')
      : 'all',
    team: sp.get('team')?.slice(0, 80) ?? undefined,
    competition: sp.get('competition')?.slice(0, 80) ?? undefined,
    publisher: sp.get('publisher')?.slice(0, 80) ?? undefined,
    query: sp.get('q')?.slice(0, 120) ?? undefined,
    breakingOnly: sp.get('breaking') === '1',
    trendingOnly: sp.get('trending') === '1',
    transferCentre: sp.get('transfers') === '1',
    squadWatch: sp.get('squad') === '1',
    limit,
    offset,
  })

  // Public response strictly omits admin overrides, internal source URLs, and diagnostics.
  return NextResponse.json(
    {
      generatedAt: snapshot.generatedAt,
      expiresAt: snapshot.expiresAt,
      dataMode: snapshot.dataMode,
      staleNote: snapshot.staleNote,
      total: articles.length,
      articles,
    },
    { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' } },
  )
}
