import { NextRequest, NextResponse } from 'next/server'
import { getMatchweek } from '@/lib/feed'
import { getSeedPlayers } from '@/lib/players/directory'
import { WORLD_COMPETITIONS } from '@/lib/world/directory'

export const dynamic = 'force-dynamic'

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/gi, 'o')
    .replace(/ß/g, 'ss')
    .replace(/ł/gi, 'l')
    .replace(/æ/gi, 'ae')
    .replace(/œ/gi, 'oe')
    .toLowerCase()
    .trim()
}

export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get('q') ?? ''
  const query = rawQuery.trim().slice(0, 80)
  const needle = normalize(query)

  if (needle.length < 2) {
    return NextResponse.json(
      {
        query,
        matches: [],
        players: [],
        clubs: [],
        competitions: [],
        news: [],
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const [matchweek, seedPlayers] = await Promise.all([
    getMatchweek(),
    Promise.resolve(getSeedPlayers()),
  ])

  const matches = matchweek.fixtures
    .filter((fx) =>
      normalize(
        `${fx.home.name} ${fx.away.name} ${fx.leagueName} ${fx.leagueShortName} ${fx.venue} ${fx.city}`,
      ).includes(needle),
    )
    .slice(0, 10)
    .map((fx) => ({
      id: fx.id,
      homeName: fx.home.name,
      homeLogo: fx.home.logo,
      awayName: fx.away.name,
      awayLogo: fx.away.logo,
      homeScore: fx.homeScore,
      awayScore: fx.awayScore,
      status: fx.status,
      statusDetail: fx.statusDetail,
      date: fx.date,
      leagueSlug: fx.leagueSlug,
      leagueShortName: fx.leagueShortName,
    }))

  const clubMap = new Map<
    string,
    { id: string; name: string; logo: string; leagueSlug: string; leagueShortName: string; rank: number; points: number }
  >()
  for (const fx of matchweek.fixtures) {
    for (const side of [fx.home, fx.away]) {
      const key = `${fx.leagueSlug}:${side.id}`
      if (!clubMap.has(key) && normalize(`${side.name} ${side.shortName} ${fx.leagueShortName}`).includes(needle)) {
        clubMap.set(key, {
          id: side.id,
          name: side.name,
          logo: side.logo,
          leagueSlug: fx.leagueSlug,
          leagueShortName: fx.leagueShortName,
          rank: side.rank,
          points: side.points,
        })
      }
    }
  }
  const clubs = [...clubMap.values()].slice(0, 12)

  const players = seedPlayers
    .filter((player) =>
      normalize(
        `${player.name} ${player.shortName} ${player.clubName} ${player.leagueName} ${player.nationality} ${player.positionName}`,
      ).includes(needle),
    )
    .slice(0, 12)
    .map((player) => ({
      id: player.id,
      name: player.name,
      clubName: player.clubName,
      leagueName: player.leagueName,
      positionCode: player.positionCode,
      jersey: player.jersey,
      nationality: player.nationality,
      region: player.region,
    }))

  const competitions = WORLD_COMPETITIONS.filter((comp) =>
    normalize(`${comp.name} ${comp.shortName} ${comp.country} ${comp.continent} ${comp.id}`).includes(needle),
  )
    .slice(0, 10)
    .map((comp) => ({
      id: comp.id,
      name: comp.name,
      shortName: comp.shortName,
      country: comp.country,
      continent: comp.continent,
      coverage: comp.coverage,
    }))

  const news = matchweek.insiderWire
    .filter(
      (item) =>
        isSafeHttpUrl(item.url) &&
        normalize(`${item.title} ${item.source} ${item.tag} ${item.excerpt ?? ''}`).includes(needle),
    )
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      title: item.title,
      source: item.source,
      url: item.url,
      timeLabel: item.timeLabel,
      tag: item.tag,
    }))

  return NextResponse.json(
    {
      query,
      matches,
      players,
      clubs,
      competitions,
      news,
    },
    { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } },
  )
}
