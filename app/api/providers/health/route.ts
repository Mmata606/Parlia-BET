import { NextResponse } from 'next/server'
import { getLastGoodCardStatus } from '@/lib/feed'

export const dynamic = 'force-dynamic'

export async function GET() {
  const card = getLastGoodCardStatus()
  const freshness =
    card.dataMode === 'live'
      ? 'live'
      : card.hasCachedCard
        ? 'stale'
        : 'unavailable'

  return NextResponse.json(
    {
      freshness,
      updatedAt: card.generatedAt,
      hasFixtures: card.hasCachedCard,
      fixtureCount: card.fixtureCount,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    },
  )
}
