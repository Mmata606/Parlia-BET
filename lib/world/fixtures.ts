import { mapWithConcurrency } from '../async'
import { dateKeyInTimeZone, formatShortDate } from '../format'
import { TIME_ZONE } from '../leagues'
import {
  WORLD_COMPETITIONS,
  filterCompetitions,
  getWorldCompetition,
} from './directory'
import { fetchEspnScoreboardRaw, fetchEspnStandingsRaw } from './provider'
import type {
  FixtureWindow,
  MatchdayGroup,
  WorldCompetition,
  WorldCompetitionDetail,
  WorldFixture,
  WorldStandingRow,
} from './types'

// Module 2: Fixture Explorer
// Fetches real scoreboard fixtures and standings across verified competitions.
// Never invents fixtures; groups cleanly by Matchday / date.

type RawEspnStat = { name?: string; value?: number; displayValue?: string }

type RawEspnEvent = {
  id?: string
  date?: string
  season?: { slug?: string }
  competitions?: Array<{
    date?: string
    venue?: { fullName?: string; address?: { city?: string } }
    status?: {
      displayClock?: string
      type?: { state?: string; shortDetail?: string; description?: string }
    }
    notes?: Array<{ headline?: string }>
    competitors?: Array<{
      homeAway?: string
      form?: string
      score?: string
      records?: Array<{ type?: string; summary?: string }>
      team?: {
        id?: string
        displayName?: string
        shortDisplayName?: string
        name?: string
        abbreviation?: string
        logo?: string
      }
    }>
  }>
}

type RawScoreboard = {
  events?: RawEspnEvent[]
}

type RawStandings = {
  children?: Array<{
    standings?: {
      entries?: Array<{
        note?: { description?: string }
        team?: {
          id?: string
          displayName?: string
          shortDisplayName?: string
          name?: string
          abbreviation?: string
          logo?: string
          logos?: Array<{ href?: string }>
        }
        stats?: RawEspnStat[]
      }>
    }
  }>
}

function statNum(stats: RawEspnStat[] | undefined, name: string): number {
  const found = stats?.find((s) => s.name === name)?.value
  return typeof found === 'number' && Number.isFinite(found) ? found : 0
}

function parseScore(val: string | undefined): number | null {
  if (val === undefined || val === null || val === '') return null
  const num = Number(val)
  return Number.isFinite(num) ? num : null
}

function formatKickoff(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso))
  } catch {
    return '--:--'
  }
}

export function addDaysToDateKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + delta))
  return dt.toISOString().slice(0, 10)
}

function mapRawEvent(event: RawEspnEvent, competition: WorldCompetition): WorldFixture | null {
  const comp = event.competitions?.[0]
  if (!event.id || !event.date || !comp) return null
  const home = comp.competitors?.find((c) => c.homeAway === 'home')
  const away = comp.competitors?.find((c) => c.homeAway === 'away')
  if (!home?.team || !away?.team) return null

  const state = comp.status?.type?.state
  const status: WorldFixture['status'] = state === 'in' ? 'in' : state === 'post' ? 'post' : 'pre'
  const statusDetail =
    status === 'in'
      ? comp.status?.type?.shortDetail || comp.status?.displayClock || 'Live'
      : status === 'post'
        ? comp.status?.type?.shortDetail || 'FT'
        : formatKickoff(event.date)

  return {
    id: `${competition.id}-${event.id}`,
    eventId: event.id,
    competitionId: competition.id,
    competitionName: competition.name,
    competitionShortName: competition.shortName,
    continent: competition.continent,
    country: competition.country,
    category: competition.category,
    round: comp.notes?.[0]?.headline || null,
    date: event.date,
    dateKey: dateKeyInTimeZone(event.date),
    kickoffLabel: formatKickoff(event.date),
    status,
    statusDetail,
    venue: comp.venue?.fullName || null,
    city: comp.venue?.address?.city || null,
    home: {
      id: home.team.id || '',
      name: home.team.displayName || home.team.name || 'Home',
      shortName: home.team.shortDisplayName || home.team.name || home.team.displayName || 'Home',
      abbreviation: home.team.abbreviation || (home.team.name || 'HOM').slice(0, 3).toUpperCase(),
      logo: home.team.logo || '',
      form: home.form || '',
      record: home.records?.find((r) => r.type === 'total')?.summary || null,
    },
    away: {
      id: away.team.id || '',
      name: away.team.displayName || away.team.name || 'Away',
      shortName: away.team.shortDisplayName || away.team.name || away.team.displayName || 'Away',
      abbreviation: away.team.abbreviation || (away.team.name || 'AWY').slice(0, 3).toUpperCase(),
      logo: away.team.logo || '',
      form: away.form || '',
      record: away.records?.find((r) => r.type === 'total')?.summary || null,
    },
    homeScore: parseScore(home.score),
    awayScore: parseScore(away.score),
  }
}

export function groupFixturesByMatchday(fixtures: WorldFixture[]): MatchdayGroup[] {
  const byKey = new Map<string, { label: string; fixtures: WorldFixture[] }>()
  for (const fx of fixtures) {
    const key = fx.dateKey
    const label = formatShortDate(fx.dateKey)
    if (!byKey.has(key)) byKey.set(key, { label, fixtures: [] })
    byKey.get(key)!.fixtures.push(fx)
  }

  return [...byKey.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => ({
      key,
      label: value.label,
      fixtures: [...value.fixtures].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      ),
    }))
}

export async function fetchCompetitionStandings(competitionId: string): Promise<{
  standings: WorldStandingRow[]
  status: 'available' | 'unavailable'
  note: string
  updatedAt: string
}> {
  const res = await fetchEspnStandingsRaw<RawStandings>(competitionId)
  const entries = res.ok && res.data ? (res.data.children?.[0]?.standings?.entries ?? []) : []

  if (entries.length === 0) {
    return {
      standings: [],
      status: 'unavailable',
      note:
        !res.ok || !res.data
          ? res.error || 'No standings table published for this competition.'
          : 'No continuous league table is published for this competition (common for knockout cups or inactive tournaments).',
      updatedAt: res.updatedAt,
    }
  }

  const rows: WorldStandingRow[] = entries
    .map((entry, idx): WorldStandingRow | null => {
      const team = entry.team
      if (!team?.id) return null
      const gf = statNum(entry.stats, 'pointsFor')
      const ga = statNum(entry.stats, 'pointsAgainst')
      return {
        rank: statNum(entry.stats, 'rank') || idx + 1,
        teamId: team.id,
        teamName: team.displayName || team.name || 'Team',
        shortName: team.shortDisplayName || team.name || team.displayName || 'Team',
        abbreviation: team.abbreviation || (team.name || 'TEA').slice(0, 3).toUpperCase(),
        logo: team.logos?.[0]?.href || team.logo || '',
        played: statNum(entry.stats, 'gamesPlayed'),
        wins: statNum(entry.stats, 'wins'),
        draws: statNum(entry.stats, 'ties'),
        losses: statNum(entry.stats, 'losses'),
        gf,
        ga,
        gd: gf - ga,
        points: statNum(entry.stats, 'points'),
        note: entry.note?.description || null,
      }
    })
    .filter((row): row is WorldStandingRow => row !== null)

  return {
    standings: rows,
    status: rows.length > 0 ? 'available' : 'unavailable',
    note:
      rows.length > 0
        ? `${rows.length} teams from live competition standings.`
        : 'No standings rows returned by the feed.',
    updatedAt: res.updatedAt,
  }
}

export async function fetchCompetitionFixtures(
  competition: WorldCompetition,
  compactDate?: string,
): Promise<{
  fixtures: WorldFixture[]
  freshness: 'live' | 'cached' | 'unavailable'
  updatedAt: string
  error: string | null
}> {
  const res = await fetchEspnScoreboardRaw<RawScoreboard>(competition.id, compactDate)
  if (!res.ok || !res.data) {
    return {
      fixtures: [],
      freshness: 'unavailable',
      updatedAt: res.updatedAt,
      error: res.error,
    }
  }
  const fixtures = (res.data.events ?? [])
    .map((ev) => mapRawEvent(ev, competition))
    .filter((fx): fx is WorldFixture => fx !== null)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  return {
    fixtures,
    freshness: res.freshness,
    updatedAt: res.updatedAt,
    error: res.error,
  }
}

export async function getCompetitionDetail(
  competitionId: string,
): Promise<WorldCompetitionDetail | null> {
  const competition = getWorldCompetition(competitionId)
  if (!competition) return null

  const todayKey = dateKeyInTimeZone()
  const dateKeys = [-2, -1, 0, 1, 2, 3, 4].map((d) => addDaysToDateKey(todayKey, d).replace(/-/g, ''))

  const [currentSb, standingsRes, windowSbs] = await Promise.all([
    fetchCompetitionFixtures(competition),
    fetchCompetitionStandings(competition.id),
    mapWithConcurrency(dateKeys, 4, (compact) => fetchCompetitionFixtures(competition, compact)),
  ])

  const byId = new Map<string, WorldFixture>()
  for (const fx of currentSb.fixtures) byId.set(fx.id, fx)
  for (const sb of windowSbs) {
    for (const fx of sb.fixtures) byId.set(fx.id, fx)
  }

  const allFixtures = [...byId.values()].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )

  const freshness: WorldCompetitionDetail['freshness'] =
    currentSb.freshness === 'live'
      ? 'live'
      : currentSb.freshness === 'cached'
        ? 'cached'
        : 'unavailable'

  const notice =
    allFixtures.length === 0
      ? 'No fixtures are currently scheduled in this competition window. Try another competition or check back closer to matchday.'
      : currentSb.error

  return {
    competition,
    standings: standingsRes.standings,
    standingsStatus: standingsRes.status,
    standingsNote: standingsRes.note,
    matchdays: groupFixturesByMatchday(allFixtures),
    fixturesCount: allFixtures.length,
    updatedAt: currentSb.updatedAt,
    freshness,
    notice,
  }
}

const DEFAULT_EXPLORER_SLUGS = [
  'eng.1',
  'eng.2',
  'esp.1',
  'ita.1',
  'ger.1',
  'fra.1',
  'por.1',
  'ned.1',
  'bel.1',
  'sco.1',
  'tur.1',
  'uefa.champions',
  'uefa.europa',
  'uefa.europa.conf',
  'rsa.1',
  'nga.1',
  'bra.1',
  'arg.1',
  'usa.1',
  'mex.1',
  'jpn.1',
  'ksa.1',
  'aus.1',
  'eng.fa',
]

export async function queryWorldFixtures(options: {
  window: FixtureWindow
  competitionId?: string
  continent?: string
  country?: string
  query?: string
}): Promise<{
  fixtures: WorldFixture[]
  matchdays: MatchdayGroup[]
  updatedAt: string
  scannedCompetitions: number
  freshness: 'live' | 'cached' | 'unavailable'
  notice: string | null
}> {
  const todayKey = dateKeyInTimeZone()
  const tomorrowKey = addDaysToDateKey(todayKey, 1)

  let targetCompetitions: WorldCompetition[]
  if (options.competitionId) {
    const found = getWorldCompetition(options.competitionId)
    targetCompetitions = found ? [found] : []
  } else if (options.continent || options.country || options.query) {
    targetCompetitions = filterCompetitions({
      continent: options.continent,
      country: options.country,
      query: options.query,
    }).slice(0, 20)
  } else {
    targetCompetitions = DEFAULT_EXPLORER_SLUGS.map((id) => getWorldCompetition(id)).filter(
      (c): c is WorldCompetition => c !== null,
    )
    if (targetCompetitions.length === 0) {
      targetCompetitions = WORLD_COMPETITIONS.slice(0, 20)
    }
  }

  let compactDate: string | undefined
  if (options.window === 'today') compactDate = todayKey.replace(/-/g, '')
  else if (options.window === 'tomorrow') compactDate = tomorrowKey.replace(/-/g, '')
  else if (options.window === 'completed') compactDate = addDaysToDateKey(todayKey, -1).replace(/-/g, '')

  const results = await mapWithConcurrency(targetCompetitions, 6, (comp) =>
    fetchCompetitionFixtures(comp, compactDate),
  )

  const seen = new Map<string, WorldFixture>()
  let newestUpdated = ''
  let anyLive = false
  let anyCached = false

  for (const r of results) {
    if (r.freshness === 'live') anyLive = true
    if (r.freshness === 'cached') anyCached = true
    if (r.updatedAt > newestUpdated) newestUpdated = r.updatedAt
    for (const fx of r.fixtures) {
      seen.set(fx.id, fx)
    }
  }

  let filtered = [...seen.values()]
  if (options.window === 'today') {
    filtered = filtered.filter((fx) => fx.dateKey === todayKey || fx.status === 'in')
  } else if (options.window === 'tomorrow') {
    filtered = filtered.filter((fx) => fx.dateKey === tomorrowKey)
  } else if (options.window === 'completed') {
    filtered = filtered.filter((fx) => fx.status === 'post')
  } else if (options.window === 'upcoming') {
    filtered = filtered.filter((fx) => fx.status === 'pre' && fx.dateKey >= todayKey)
  }

  filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  const freshness = anyLive ? 'live' : anyCached ? 'cached' : 'unavailable'
  const notice =
    filtered.length === 0
      ? `No ${options.window} fixtures returned for the selected filters across ${targetCompetitions.length} checked competitions.`
      : targetCompetitions.length >= 20 && !options.competitionId
        ? `Showing real fixtures scanned across ${targetCompetitions.length} active competitions. Open any competition in the directory for its full schedule.`
        : null

  return {
    fixtures: filtered,
    matchdays: groupFixturesByMatchday(filtered),
    updatedAt: newestUpdated || new Date().toISOString(),
    scannedCompetitions: targetCompetitions.length,
    freshness,
    notice,
  }
}
