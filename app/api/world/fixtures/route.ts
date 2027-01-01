import { NextRequest, NextResponse } from 'next/server'
import { queryWorldFixtures } from '@/lib/world/fixtures'
import type { FixtureWindow } from '@/lib/world/types'

export const runtime = 'nodejs'

const ALLOWED_WINDOWS = new Set<FixtureWindow>(['today', 'tomorrow', 'upcoming', 'completed'])

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const rawWindow = searchParams.get('window') ?? 'today'
  const windowKey: FixtureWindow = ALLOWED_WINDOWS.has(rawWindow as FixtureWindow)
    ? (rawWindow as FixtureWindow)
    : 'today'

  const competitionId = searchParams.get('competition')?.trim() || undefined
  const continent = searchParams.get('continent')?.trim().slice(0, 40) || undefined
  const country = searchParams.get('country')?.trim().slice(0, 50) || undefined
  const query = searchParams.get('q')?.trim().slice(0, 80) || undefined

  if (competitionId && !/^[a-z0-9._-]+$/.test(competitionId)) {
    return NextResponse.json({ error: 'Invalid competition identifier.' }, { status: 400 })
  }

  const result = await queryWorldFixtures({
    window: windowKey,
    competitionId,
    continent,
    country,
    query,
  })

  return NextResponse.json({
    window: windowKey,
    count: result.fixtures.length,
    scannedCompetitions: result.scannedCompetitions,
    freshness: result.freshness,
    updatedAt: result.updatedAt,
    notice: result.notice,
    matchdays: result.matchdays,
    fixtures: result.fixtures,
  })
}
