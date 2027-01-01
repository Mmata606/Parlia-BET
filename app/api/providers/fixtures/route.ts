import { NextResponse } from 'next/server'
import { fetchUnifiedFixtures, isSupportedLeagueSlug } from '@/lib/providers'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const league = searchParams.get('league') ?? 'eng.1'
  const seasonParam = searchParams.get('season') ?? '2025'

  if (!isSupportedLeagueSlug(league)) {
    return NextResponse.json({ error: 'Unsupported league parameter.' }, { status: 400 })
  }
  if (!/^20\d{2}$/.test(seasonParam)) {
    return NextResponse.json({ error: 'Invalid season parameter.' }, { status: 400 })
  }

  const season = Number(seasonParam)
  const result = await fetchUnifiedFixtures(league, season)

  return NextResponse.json(
    {
      league,
      season,
      count: result.data.length,
      freshness: result.freshness,
      updatedAt: result.updatedAt,
      cached: result.cached,
      notice: result.notice,
      matches: result.data.slice(0, 120),
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    },
  )
}
