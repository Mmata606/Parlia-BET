import { NextRequest, NextResponse } from 'next/server'
import { getFeaturedStadiumWeather, getStadiumWeather } from '@/lib/weather/provider'
import { findVerifiedStadium } from '@/lib/weather/stadiums'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams
  const stadiumId = sp.get('stadiumId')?.slice(0, 64)
  const venue = sp.get('venue')?.slice(0, 100)
  const home = sp.get('home')?.slice(0, 80)
  const kickoff = sp.get('kickoff')?.slice(0, 40)

  if (stadiumId || venue || home) {
    const stadium = findVerifiedStadium({
      id: stadiumId ?? undefined,
      venue: venue ?? undefined,
      homeTeam: home ?? undefined,
    })
    if (!stadium) {
      return NextResponse.json(
        { available: false, reason: 'Stadium coordinates not yet verified.' },
        { status: 404 },
      )
    }
    const forecast = await getStadiumWeather(stadium, kickoff ?? undefined)
    if (!forecast) {
      return NextResponse.json(
        { available: false, reason: 'Weather provider temporarily unavailable.' },
        { status: 503 },
      )
    }
    return NextResponse.json(
      { available: true, forecast },
      { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } },
    )
  }

  const forecasts = await getFeaturedStadiumWeather()
  return NextResponse.json(
    { count: forecasts.length, forecasts },
    { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } },
  )
}
