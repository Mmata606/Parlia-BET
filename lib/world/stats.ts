import { dateKeyInTimeZone } from '../format'
import { TIME_ZONE } from '../leagues'
import { fetchCompetitionStandings } from './fixtures'
import { fetchEspnSummaryRaw } from './provider'
import type {
  HeadToHeadMeeting,
  HeadToHeadSummary,
  RawMatchStatItem,
  RecentMatchEntry,
  SplitPerformance,
  TeamPerformanceStats,
  WorldCompetition,
  WorldFixture,
  WorldMatchStats,
  WorldStandingRow,
} from './types'

// Module 3: Match Statistics
// Extracts verified match stats, recent team performance, home/away splits,
// BTTS / Over-Under / clean sheets, and head-to-head history from ESPN summaries.
// Zero fabricated numbers: missing metrics remain null and are explicitly listed.

type RawLastFiveEvent = {
  id?: string
  gameDate?: string
  atVs?: string
  homeTeamId?: string
  awayTeamId?: string
  homeTeamScore?: string
  awayTeamScore?: string
  gameResult?: string
  competitionName?: string
  leagueAbbreviation?: string
  opponent?: {
    id?: string
    displayName?: string
    abbreviation?: string
    logo?: string
  }
  opponentLogo?: string
}

type RawSummaryResponse = {
  header?: {
    competitions?: Array<{
      date?: string
      status?: {
        displayClock?: string
        type?: { state?: string; shortDetail?: string }
      }
      competitors?: Array<{
        id?: string
        homeAway?: string
        score?: string
        records?: Array<{ type?: string; summary?: string }>
        team?: {
          id?: string
          displayName?: string
          shortDisplayName?: string
          name?: string
          abbreviation?: string
          logos?: Array<{ href?: string }>
        }
      }>
    }>
  }
  gameInfo?: {
    venue?: { fullName?: string; address?: { city?: string } }
  }
  lastFiveGames?: Array<{
    team?: { id?: string; displayName?: string; abbreviation?: string; logo?: string }
    events?: RawLastFiveEvent[]
  }>
  seasonseries?: Array<{
    title?: string
    summary?: string
    events?: Array<{
      id?: string
      date?: string
      competitors?: Array<{
        homeAway?: string
        winner?: boolean
        score?: string | number
        team?: { id?: string; displayName?: string; shortDisplayName?: string }
      }>
    }>
  }>
  boxscore?: {
    teams?: Array<{
      team?: { id?: string }
      statistics?: Array<{ name?: string; label?: string; displayValue?: string }>
    }>
  }
}

function toInt(val: string | number | undefined): number | null {
  if (val === undefined || val === null || val === '') return null
  const n = Number(val)
  return Number.isFinite(n) ? n : null
}

function round1(val: number): number {
  return Math.round(val * 10) / 10
}

function emptySplit(): SplitPerformance {
  return {
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    avgGoalsFor: null,
    avgGoalsAgainst: null,
    cleanSheets: 0,
  }
}

function computeSplit(entries: RecentMatchEntry[]): SplitPerformance {
  if (entries.length === 0) return emptySplit()
  const played = entries.length
  const wins = entries.filter((e) => e.result === 'W').length
  const draws = entries.filter((e) => e.result === 'D').length
  const losses = entries.filter((e) => e.result === 'L').length
  const goalsFor = entries.reduce((s, e) => s + e.goalsFor, 0)
  const goalsAgainst = entries.reduce((s, e) => s + e.goalsAgainst, 0)
  const cleanSheets = entries.filter((e) => e.goalsAgainst === 0).length
  return {
    played,
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    avgGoalsFor: round1(goalsFor / played),
    avgGoalsAgainst: round1(goalsAgainst / played),
    cleanSheets,
  }
}

function buildTeamStats(
  teamId: string,
  teamName: string,
  abbreviation: string,
  logo: string,
  rawEvents: RawLastFiveEvent[] | undefined,
  standing: WorldStandingRow | undefined,
): TeamPerformanceStats {
  const recentMatches: RecentMatchEntry[] = []

  for (const ev of rawEvents ?? []) {
    if (!ev.gameDate) continue
    const homeScore = toInt(ev.homeTeamScore)
    const awayScore = toInt(ev.awayTeamScore)
    if (homeScore === null || awayScore === null) continue
    const isHome = ev.homeTeamId === teamId || ev.atVs === 'vs'
    const goalsFor = isHome ? homeScore : awayScore
    const goalsAgainst = isHome ? awayScore : homeScore
    const result: 'W' | 'D' | 'L' =
      ev.gameResult === 'W' || ev.gameResult === 'D' || ev.gameResult === 'L'
        ? ev.gameResult
        : goalsFor > goalsAgainst
          ? 'W'
          : goalsFor < goalsAgainst
            ? 'L'
            : 'D'
    recentMatches.push({
      id: ev.id || `${ev.gameDate}-${ev.opponent?.id ?? 'opp'}`,
      date: ev.gameDate,
      competitionName: ev.leagueAbbreviation || ev.competitionName || '',
      opponentName: ev.opponent?.displayName || 'Opponent',
      opponentAbbr: ev.opponent?.abbreviation || 'OPP',
      opponentLogo: ev.opponent?.logo || ev.opponentLogo || '',
      isHome,
      goalsFor,
      goalsAgainst,
      result,
      scoreLabel: `${goalsFor}–${goalsAgainst}`,
    })
  }

  recentMatches.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const n = recentMatches.length
  const pctOf = (count: number) => (n > 0 ? Math.round((count / n) * 100) : null)

  const wins = recentMatches.filter((m) => m.result === 'W').length
  const draws = recentMatches.filter((m) => m.result === 'D').length
  const losses = recentMatches.filter((m) => m.result === 'L').length
  const goalsScored = recentMatches.reduce((s, m) => s + m.goalsFor, 0)
  const goalsConceded = recentMatches.reduce((s, m) => s + m.goalsAgainst, 0)
  const bttsCount = recentMatches.filter((m) => m.goalsFor > 0 && m.goalsAgainst > 0).length
  const over15Count = recentMatches.filter((m) => m.goalsFor + m.goalsAgainst >= 2).length
  const over25Count = recentMatches.filter((m) => m.goalsFor + m.goalsAgainst >= 3).length
  const over35Count = recentMatches.filter((m) => m.goalsFor + m.goalsAgainst >= 4).length
  const cleanSheets = recentMatches.filter((m) => m.goalsAgainst === 0).length
  const failedToScore = recentMatches.filter((m) => m.goalsFor === 0).length

  return {
    teamId,
    teamName,
    abbreviation,
    logo,
    leaguePosition: standing?.rank ?? null,
    leaguePoints: standing?.points ?? null,
    leaguePlayed: standing?.played ?? null,
    leagueGd: standing?.gd ?? null,
    sampleSize: n,
    recentMatches,
    wins,
    draws,
    losses,
    goalsScored,
    goalsConceded,
    avgGoalsScored: n > 0 ? round1(goalsScored / n) : null,
    avgGoalsConceded: n > 0 ? round1(goalsConceded / n) : null,
    bttsCount,
    bttsPct: pctOf(bttsCount),
    over15Count,
    over15Pct: pctOf(over15Count),
    over25Count,
    over25Pct: pctOf(over25Count),
    over35Count,
    over35Pct: pctOf(over35Count),
    cleanSheets,
    cleanSheetPct: pctOf(cleanSheets),
    failedToScore,
    homeSplit: computeSplit(recentMatches.filter((m) => m.isHome)),
    awaySplit: computeSplit(recentMatches.filter((m) => !m.isHome)),
    dataNote:
      n === 0
        ? 'No recent completed match history published for this team.'
        : n < 5
          ? `Based on ${n} recent completed match${n === 1 ? '' : 'es'} returned by the feed.`
          : 'Based on the last 5 completed matches returned by the feed.',
  }
}

function buildHeadToHead(
  seriesList: RawSummaryResponse['seasonseries'],
  homeTeamId: string,
  awayTeamId: string,
): HeadToHeadSummary {
  const h2h = seriesList?.[0]
  if (!h2h?.events?.length) {
    return {
      available: false,
      summaryText: 'No verified head-to-head history returned for this fixture.',
      totalMeetings: 0,
      homeTeamWins: 0,
      draws: 0,
      awayTeamWins: 0,
      bttsCount: 0,
      over25Count: 0,
      meetings: [],
      unavailableReason: 'Head-to-head history is not published by the feed for this pairing.',
    }
  }

  const meetings: HeadToHeadMeeting[] = []
  let homeTeamWins = 0
  let awayTeamWins = 0
  let draws = 0
  let bttsCount = 0
  let over25Count = 0

  for (const ev of h2h.events) {
    const h = ev.competitors?.find((c) => c.homeAway === 'home')
    const a = ev.competitors?.find((c) => c.homeAway === 'away')
    const hScore = toInt(h?.score)
    const aScore = toInt(a?.score)
    if (!h?.team || !a?.team || !ev.date || hScore === null || aScore === null) continue

    const winner: 'home' | 'away' | 'draw' =
      hScore > aScore ? 'home' : aScore > hScore ? 'away' : 'draw'
    if (winner === 'draw') {
      draws++
    } else {
      const winnerId = winner === 'home' ? h.team.id : a.team.id
      if (winnerId === homeTeamId) homeTeamWins++
      else if (winnerId === awayTeamId) awayTeamWins++
    }
    if (hScore > 0 && aScore > 0) bttsCount++
    if (hScore + aScore >= 3) over25Count++

    meetings.push({
      id: ev.id || `${ev.date}-${h.team.id}`,
      date: ev.date,
      scoreLabel: `${hScore}–${aScore}`,
      homeName: h.team.shortDisplayName || h.team.displayName || 'Home',
      awayName: a.team.shortDisplayName || a.team.displayName || 'Away',
      homeScore: hScore,
      awayScore: aScore,
      winner,
    })
  }

  meetings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return {
    available: meetings.length > 0,
    summaryText:
      h2h.summary ||
      (meetings.length > 0
        ? `${meetings.length} recent meeting${meetings.length === 1 ? '' : 's'} found.`
        : 'No completed head-to-head scores available.'),
    totalMeetings: meetings.length,
    homeTeamWins,
    draws,
    awayTeamWins,
    bttsCount,
    over25Count,
    meetings,
    unavailableReason:
      meetings.length === 0 ? 'Head-to-head entries did not contain completed scores.' : null,
  }
}

function buildRawMatchStats(
  summary: RawSummaryResponse,
  homeTeamId: string,
  awayTeamId: string,
): RawMatchStatItem[] {
  const teams = summary.boxscore?.teams ?? []
  const hStats = teams.find((t) => t.team?.id === homeTeamId)?.statistics ?? []
  const aStats = teams.find((t) => t.team?.id === awayTeamId)?.statistics ?? []
  if (hStats.length === 0 && aStats.length === 0) return []

  const awayByName = new Map(aStats.map((s) => [s.name || s.label || '', s.displayValue || '—']))
  return hStats
    .slice(0, 12)
    .map((stat) => {
      const key = stat.name || stat.label || ''
      if (!key) return null
      return {
        label: stat.label || stat.name || key,
        homeValue: stat.displayValue || '—',
        awayValue: awayByName.get(key) || '—',
      }
    })
    .filter((item): item is RawMatchStatItem => item !== null)
}

function buildTrends(
  home: TeamPerformanceStats,
  away: TeamPerformanceStats,
  h2h: HeadToHeadSummary,
): string[] {
  const trends: string[] = []
  if (home.sampleSize >= 3 && home.bttsPct !== null && home.bttsPct >= 60) {
    trends.push(`${home.teamName} saw both teams score in ${home.bttsCount} of their last ${home.sampleSize} matches (${home.bttsPct}%).`)
  }
  if (away.sampleSize >= 3 && away.bttsPct !== null && away.bttsPct >= 60) {
    trends.push(`${away.teamName} saw both teams score in ${away.bttsCount} of their last ${away.sampleSize} matches (${away.bttsPct}%).`)
  }
  if (home.sampleSize >= 3 && home.over25Pct !== null && home.over25Pct >= 60) {
    trends.push(`${home.teamName} went Over 2.5 goals in ${home.over25Count}/${home.sampleSize} recent games.`)
  }
  if (away.sampleSize >= 3 && away.over25Pct !== null && away.over25Pct >= 60) {
    trends.push(`${away.teamName} went Over 2.5 goals in ${away.over25Count}/${away.sampleSize} recent games.`)
  }
  if (home.sampleSize >= 3 && home.cleanSheets >= 2) {
    trends.push(`${home.teamName} kept ${home.cleanSheets} clean sheets across their last ${home.sampleSize} games.`)
  }
  if (away.sampleSize >= 3 && away.cleanSheets >= 2) {
    trends.push(`${away.teamName} kept ${away.cleanSheets} clean sheets across their last ${away.sampleSize} games.`)
  }
  if (h2h.available && h2h.totalMeetings >= 3) {
    trends.push(`Head-to-head: Over 2.5 landed in ${h2h.over25Count}/${h2h.totalMeetings} meetings; BTTS landed in ${h2h.bttsCount}/${h2h.totalMeetings}.`)
  }
  return trends
}

export async function fetchWorldMatchStats(
  competition: WorldCompetition,
  eventId: string,
): Promise<WorldMatchStats | null> {
  const [summaryRes, standingsRes] = await Promise.all([
    fetchEspnSummaryRaw<RawSummaryResponse>(competition.id, eventId),
    competition.hasStandings
      ? fetchCompetitionStandings(competition.id)
      : Promise.resolve({ standings: [], status: 'unavailable' as const, note: '', updatedAt: new Date().toISOString() }),
  ])

  if (!summaryRes.ok || !summaryRes.data) return null
  const comp = summaryRes.data.header?.competitions?.[0]
  if (!comp?.date) return null

  const homeComp = comp.competitors?.find((c) => c.homeAway === 'home')
  const awayComp = comp.competitors?.find((c) => c.homeAway === 'away')
  if (!homeComp?.team || !awayComp?.team) return null

  const homeId = homeComp.team.id || homeComp.id || ''
  const awayId = awayComp.team.id || awayComp.id || ''
  const state = comp.status?.type?.state
  const status: WorldFixture['status'] = state === 'in' ? 'in' : state === 'post' ? 'post' : 'pre'

  let kickoffLabel = '--:--'
  try {
    kickoffLabel = new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(comp.date))
  } catch {
    // ignore
  }

  const fixture: WorldFixture = {
    id: `${competition.id}-${eventId}`,
    eventId,
    competitionId: competition.id,
    competitionName: competition.name,
    competitionShortName: competition.shortName,
    continent: competition.continent,
    country: competition.country,
    category: competition.category,
    round: null,
    date: comp.date,
    dateKey: dateKeyInTimeZone(comp.date),
    kickoffLabel,
    status,
    statusDetail: comp.status?.type?.shortDetail || (status === 'pre' ? kickoffLabel : 'FT'),
    venue: summaryRes.data.gameInfo?.venue?.fullName || null,
    city: summaryRes.data.gameInfo?.venue?.address?.city || null,
    home: {
      id: homeId,
      name: homeComp.team.displayName || homeComp.team.name || 'Home',
      shortName: homeComp.team.shortDisplayName || homeComp.team.name || homeComp.team.displayName || 'Home',
      abbreviation: homeComp.team.abbreviation || 'HOM',
      logo: homeComp.team.logos?.[0]?.href || '',
      form: '',
      record: homeComp.records?.find((r) => r.type === 'total')?.summary || null,
    },
    away: {
      id: awayId,
      name: awayComp.team.displayName || awayComp.team.name || 'Away',
      shortName: awayComp.team.shortDisplayName || awayComp.team.name || awayComp.team.displayName || 'Away',
      abbreviation: awayComp.team.abbreviation || 'AWY',
      logo: awayComp.team.logos?.[0]?.href || '',
      form: '',
      record: awayComp.records?.find((r) => r.type === 'total')?.summary || null,
    },
    homeScore: toInt(homeComp.score),
    awayScore: toInt(awayComp.score),
  }

  const standingById = new Map(standingsRes.standings.map((r) => [r.teamId, r]))
  const lastFive = summaryRes.data.lastFiveGames ?? []
  const homeLastFive = lastFive.find((g) => g.team?.id === homeId)?.events
  const awayLastFive = lastFive.find((g) => g.team?.id === awayId)?.events

  const homeStats = buildTeamStats(
    homeId,
    fixture.home.shortName,
    fixture.home.abbreviation,
    fixture.home.logo,
    homeLastFive,
    standingById.get(homeId),
  )
  const awayStats = buildTeamStats(
    awayId,
    fixture.away.shortName,
    fixture.away.abbreviation,
    fixture.away.logo,
    awayLastFive,
    standingById.get(awayId),
  )

  const headToHead = buildHeadToHead(summaryRes.data.seasonseries, homeId, awayId)
  const matchStats = buildRawMatchStats(summaryRes.data, homeId, awayId)

  const unavailableFields: string[] = []
  if (homeStats.sampleSize === 0) unavailableFields.push(`${fixture.home.shortName} recent match history`)
  if (awayStats.sampleSize === 0) unavailableFields.push(`${fixture.away.shortName} recent match history`)
  if (!headToHead.available) unavailableFields.push('Head-to-head meeting history')
  if (homeStats.leaguePosition === null && awayStats.leaguePosition === null) {
    unavailableFields.push('League table position')
  }
  if (matchStats.length === 0) unavailableFields.push('Boxscore match statistics')

  return {
    fixture,
    homeStats,
    awayStats,
    headToHead,
    matchStats,
    trends: buildTrends(homeStats, awayStats, headToHead),
    unavailableFields,
    updatedAt: summaryRes.updatedAt,
    freshness: summaryRes.freshness,
  }
}
