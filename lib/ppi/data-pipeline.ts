import { sastDateKey } from '../engine/time'
import type {
  CanonicalMatch,
  DataQualityReport,
  FeatureVector,
  TeamHistoryRecord,
  ValidationIssue,
} from './types'

export type RawHistoricalRecord = {
  id?: string | number
  eventId?: string | number
  league?: string
  season?: number
  kickoff?: string
  homeId?: string | number
  homeTeam?: string
  awayId?: string | number
  awayTeam?: string
  homeGoals?: number | null
  awayGoals?: number | null
  source?: string
  shotXgHome?: number | null
  shotXgAway?: number | null
  marketOdds?: { home: number; draw: number; away: number; capturedAt: string } | null
  venue?: string | null
  weather?: string | null
}

/** Deterministic canonical team identifier (prefers explicit ID, falls back to normalized slug). */
export function canonicalTeamId(id: string | number | undefined, name: string | undefined, league?: string): string {
  const rawId = id != null ? String(id).trim() : ''
  if (rawId) return league ? `${league}:team:${rawId}` : `team:${rawId}`
  const slug = (name ?? 'unknown')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return league ? `${league}:name:${slug || 'unknown'}` : `name:${slug || 'unknown'}`
}

/**
 * Validates, normalizes, and deduplicates raw match records into canonical format.
 * Never fabricates missing goals, xG, or odds.
 */
export function validateAndNormalizeMatches(
  raw: RawHistoricalRecord[],
  defaultSource = 'ESPN public API',
): { matches: CanonicalMatch[]; report: DataQualityReport } {
  const seenEventIds = new Set<string>()
  const seenFixtureKeys = new Set<string>()
  const issues: ValidationIssue[] = []
  const matches: CanonicalMatch[] = []
  const sources = new Set<string>()
  const leagues: Record<string, number> = {}
  const seasons: Record<string, number> = {}
  let duplicateCount = 0
  let rejectedCount = 0
  let earliestKickoff: string | null = null
  let latestKickoff: string | null = null
  let hasGenuineShotXg = false
  let hasMarketOdds = false

  raw.forEach((row, index) => {
    const idStr = row.id != null ? String(row.id).trim() : ''
    const eventStr = row.eventId != null ? String(row.eventId).trim() : idStr
    if (!eventStr) {
      rejectedCount += 1
      issues.push({ index, matchId: null, code: 'missing_id', message: 'Missing match/event identifier' })
      return
    }

    if (!row.kickoff || Number.isNaN(new Date(row.kickoff).getTime())) {
      rejectedCount += 1
      issues.push({ index, matchId: eventStr, code: 'invalid_kickoff', message: `Invalid kickoff timestamp: ${row.kickoff}` })
      return
    }

    const league = (row.league || 'unknown').trim()
    const homeTeam = (row.homeTeam || '').trim()
    const awayTeam = (row.awayTeam || '').trim()
    if (!homeTeam || !awayTeam) {
      rejectedCount += 1
      issues.push({ index, matchId: eventStr, code: 'missing_team', message: 'Missing home or away team name' })
      return
    }

    const homeId = canonicalTeamId(row.homeId, homeTeam, league)
    const awayId = canonicalTeamId(row.awayId, awayTeam, league)
    if (homeId === awayId) {
      rejectedCount += 1
      issues.push({ index, matchId: eventStr, code: 'self_match', message: `Team matched against itself: ${homeTeam}` })
      return
    }

    const hg = row.homeGoals ?? null
    const ag = row.awayGoals ?? null
    const invalidGoal = (g: number | null) => g !== null && (!Number.isInteger(g) || g < 0 || g > 25)
    if (invalidGoal(hg) || invalidGoal(ag) || (hg === null) !== (ag === null)) {
      rejectedCount += 1
      issues.push({ index, matchId: eventStr, code: 'invalid_goals', message: `Invalid scoreline: ${hg}-${ag}` })
      return
    }

    const dedupeEvent = `${league}:${eventStr}`
    if (seenEventIds.has(dedupeEvent)) {
      duplicateCount += 1
      issues.push({ index, matchId: eventStr, code: 'duplicate_event', message: `Duplicate event id ${dedupeEvent}` })
      return
    }

    const dateKey = sastDateKey(row.kickoff)
    const fixtureKey = `${league}:${dateKey}:${homeId}:${awayId}`
    if (seenFixtureKeys.has(fixtureKey)) {
      duplicateCount += 1
      issues.push({ index, matchId: eventStr, code: 'duplicate_fixture_key', message: `Duplicate fixture key ${fixtureKey}` })
      return
    }

    const shotXgHome =
      typeof row.shotXgHome === 'number' && Number.isFinite(row.shotXgHome) && row.shotXgHome >= 0 && row.shotXgHome <= 12
        ? row.shotXgHome
        : null
    const shotXgAway =
      typeof row.shotXgAway === 'number' && Number.isFinite(row.shotXgAway) && row.shotXgAway >= 0 && row.shotXgAway <= 12
        ? row.shotXgAway
        : null
    if (row.shotXgHome != null && shotXgHome === null) {
      issues.push({ index, matchId: eventStr, code: 'invalid_xg', message: `Ignored invalid home xG: ${row.shotXgHome}` })
    }
    if (shotXgHome !== null && shotXgAway !== null) hasGenuineShotXg = true

    let marketOdds: CanonicalMatch['marketOdds'] = null
    if (row.marketOdds) {
      const { home, draw, away, capturedAt } = row.marketOdds
      const valid =
        Number.isFinite(home) && home > 1 &&
        Number.isFinite(draw) && draw > 1 &&
        Number.isFinite(away) && away > 1 &&
        typeof capturedAt === 'string' && !Number.isNaN(new Date(capturedAt).getTime())
      if (valid) {
        marketOdds = { home, draw, away, capturedAt }
        hasMarketOdds = true
      } else {
        issues.push({ index, matchId: eventStr, code: 'invalid_odds', message: 'Ignored invalid market odds payload' })
      }
    }

    seenEventIds.add(dedupeEvent)
    seenFixtureKeys.add(fixtureKey)

    const source = row.source || defaultSource
    sources.add(source)
    const season = typeof row.season === 'number' && Number.isFinite(row.season) ? row.season : new Date(row.kickoff).getUTCFullYear()
    leagues[league] = (leagues[league] ?? 0) + 1
    seasons[String(season)] = (seasons[String(season)] ?? 0) + 1

    if (!earliestKickoff || row.kickoff < earliestKickoff) earliestKickoff = row.kickoff
    if (!latestKickoff || row.kickoff > latestKickoff) latestKickoff = row.kickoff

    matches.push({
      id: idStr || dedupeEvent,
      eventId: eventStr,
      league,
      season,
      kickoff: row.kickoff,
      dateKey,
      homeId,
      homeTeam,
      awayId,
      awayTeam,
      homeGoals: hg,
      awayGoals: ag,
      source,
      shotXgHome,
      shotXgAway,
      marketOdds,
      venue: row.venue ?? null,
      weather: row.weather ?? null,
    })
  })

  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff) || a.id.localeCompare(b.id))

  return {
    matches,
    report: {
      totalReceived: raw.length,
      validCount: matches.length,
      duplicateCount,
      rejectedCount,
      issues: issues.slice(0, 100),
      sources: [...sources],
      earliestKickoff,
      latestKickoff,
      leagues,
      seasons,
      hasGenuineShotXg,
      hasMarketOdds,
      generatedAt: new Date().toISOString(),
    },
  }
}

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Tracks strictly pre-match contextual features: exact fractional rest days,
 * fixture congestion (14-day window), opponent-adjusted recency-weighted form,
 * and shrunk head-to-head goal difference.
 */
export class ContextFeatureTracker {
  private teamHistory = new Map<string, TeamHistoryRecord[]>()
  private h2h = new Map<string, Array<{ homeId: string; homeGd: number; kickoffMs: number }>>()

  private h2hKey(a: string, b: string): string {
    return a < b ? `${a}|${b}` : `${b}|${a}`
  }

  getRestDays(teamId: string, kickoffMs: number): number | null {
    const list = this.teamHistory.get(teamId)
    if (!list || list.length === 0) return null
    const last = list[list.length - 1]
    const diffDays = (kickoffMs - last.kickoffMs) / DAY_MS
    return diffDays >= 0 ? Number(diffDays.toFixed(2)) : null
  }

  getCongestion14(teamId: string, kickoffMs: number): number {
    const list = this.teamHistory.get(teamId)
    if (!list) return 0
    const cutoff = kickoffMs - 14 * DAY_MS
    let count = 0
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].kickoffMs < cutoff) break
      if (list[i].kickoffMs < kickoffMs) count += 1
    }
    return count
  }

  /**
   * Opponent-adjusted form: recency-weighted expected-vs-actual performance.
   * Positive values mean outperforming expectation against opponent strength.
   */
  getOpponentAdjustedForm(teamId: string, currentElo: number, window = 8): number | null {
    const list = this.teamHistory.get(teamId)
    if (!list || list.length === 0) return null
    const recent = list.slice(-window)
    let wSum = 0
    let perfSum = 0
    const decay = 0.84
    for (let i = 0; i < recent.length; i += 1) {
      const rec = recent[recent.length - 1 - i]
      const w = decay ** i
      const actualScore = rec.points === 3 ? 1 : rec.points === 1 ? 0.5 : 0
      const homeAdj = rec.venue === 'home' ? 55 : -55
      const expectedScore = 1 / (1 + 10 ** ((rec.opponentElo - (currentElo + homeAdj)) / 400))
      const gdNudge = Math.tanh((rec.goalsFor - rec.goalsAgainst) / 3) * 0.2
      perfSum += w * (actualScore - expectedScore + gdNudge)
      wSum += w
    }
    return wSum > 0 ? perfSum / wSum : null
  }

  getH2H(homeId: string, awayId: string): { meetings: number; homeGoalDiff: number } {
    const key = this.h2hKey(homeId, awayId)
    const list = this.h2h.get(key)
    if (!list || list.length === 0) return { meetings: 0, homeGoalDiff: 0 }
    let sum = 0
    for (const item of list.slice(-6)) {
      sum += item.homeId === homeId ? item.homeGd : -item.homeGd
    }
    // Bayesian shrinkage toward 0 with prior strength 5 meetings.
    const meetings = Math.min(list.length, 6)
    return { meetings, homeGoalDiff: sum / (meetings + 5) }
  }

  getPlayedCount(teamId: string): number {
    return this.teamHistory.get(teamId)?.length ?? 0
  }

  record(match: CanonicalMatch, homeEloBefore: number, awayEloBefore: number): void {
    if (match.homeGoals === null || match.awayGoals === null) return
    const kickoffMs = new Date(match.kickoff).getTime()
    const hg = match.homeGoals
    const ag = match.awayGoals
    const hp: 0 | 1 | 3 = hg > ag ? 3 : hg === ag ? 1 : 0
    const ap: 0 | 1 | 3 = ag > hg ? 3 : hg === ag ? 1 : 0

    const pushTeam = (rec: TeamHistoryRecord, id: string) => {
      const list = this.teamHistory.get(id) ?? []
      list.push(rec)
      this.teamHistory.set(id, list)
    }

    pushTeam(
      {
        matchId: match.id,
        dateKey: match.dateKey,
        kickoffMs,
        league: match.league,
        opponentId: match.awayId,
        venue: 'home',
        goalsFor: hg,
        goalsAgainst: ag,
        points: hp,
        opponentElo: awayEloBefore,
      },
      match.homeId,
    )
    pushTeam(
      {
        matchId: match.id,
        dateKey: match.dateKey,
        kickoffMs,
        league: match.league,
        opponentId: match.homeId,
        venue: 'away',
        goalsFor: ag,
        goalsAgainst: hg,
        points: ap,
        opponentElo: homeEloBefore,
      },
      match.awayId,
    )

    const key = this.h2hKey(match.homeId, match.awayId)
    const hList = this.h2h.get(key) ?? []
    hList.push({ homeId: match.homeId, homeGd: hg - ag, kickoffMs })
    this.h2h.set(key, hList)
  }

  buildFeatures(
    match: CanonicalMatch,
    eloHome: number,
    eloAway: number,
    attackHome: number,
    defenceHome: number,
    attackAway: number,
    defenceAway: number,
    leagueHomeAvg: number,
    leagueAwayAvg: number,
  ): FeatureVector {
    const kickoffMs = new Date(match.kickoff).getTime()
    const h2h = this.getH2H(match.homeId, match.awayId)
    return {
      league: match.league,
      homeId: match.homeId,
      awayId: match.awayId,
      homePlayed: this.getPlayedCount(match.homeId),
      awayPlayed: this.getPlayedCount(match.awayId),
      eloHome,
      eloAway,
      eloDiff: eloHome - eloAway,
      adjFormHome: this.getOpponentAdjustedForm(match.homeId, eloHome),
      adjFormAway: this.getOpponentAdjustedForm(match.awayId, eloAway),
      restDaysHome: this.getRestDays(match.homeId, kickoffMs),
      restDaysAway: this.getRestDays(match.awayId, kickoffMs),
      congestion14Home: this.getCongestion14(match.homeId, kickoffMs),
      congestion14Away: this.getCongestion14(match.awayId, kickoffMs),
      h2hMeetings: h2h.meetings,
      h2hHomeGoalDiff: h2h.homeGoalDiff,
      attackHome,
      defenceHome,
      attackAway,
      defenceAway,
      leagueHomeAvg,
      leagueAwayAvg,
      hasGenuineShotXg: match.shotXgHome != null && match.shotXgAway != null,
    }
  }
}
