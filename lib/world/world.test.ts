import { describe, expect, it } from 'vitest'
import { buildMatchProbabilityEstimate } from './analysis'
import {
  WORLD_COMPETITIONS,
  filterCompetitions,
  getCoverageSummary,
  groupCompetitionsByHierarchy,
  listCategories,
  listContinents,
} from './directory'
import { groupFixturesByMatchday } from './fixtures'
import { fetchEspnScoreboardRaw, fetchEspnSummaryRaw } from './provider'
import type { TeamPerformanceStats, WorldFixture, WorldMatchStats } from './types'

function makeStats(overrides: Partial<TeamPerformanceStats>): TeamPerformanceStats {
  return {
    teamId: '1',
    teamName: 'Home FC',
    abbreviation: 'HOM',
    logo: '',
    leaguePosition: 3,
    leaguePoints: 34,
    leaguePlayed: 17,
    leagueGd: 12,
    sampleSize: 5,
    recentMatches: [],
    wins: 3,
    draws: 1,
    losses: 1,
    goalsScored: 9,
    goalsConceded: 5,
    avgGoalsScored: 1.8,
    avgGoalsConceded: 1.0,
    bttsCount: 3,
    bttsPct: 60,
    over15Count: 4,
    over15Pct: 80,
    over25Count: 3,
    over25Pct: 60,
    over35Count: 1,
    over35Pct: 20,
    cleanSheets: 2,
    cleanSheetPct: 40,
    failedToScore: 1,
    homeSplit: {
      played: 3,
      wins: 2,
      draws: 1,
      losses: 0,
      goalsFor: 6,
      goalsAgainst: 2,
      avgGoalsFor: 2,
      avgGoalsAgainst: 0.7,
      cleanSheets: 1,
    },
    awaySplit: {
      played: 2,
      wins: 1,
      draws: 0,
      losses: 1,
      goalsFor: 3,
      goalsAgainst: 3,
      avgGoalsFor: 1.5,
      avgGoalsAgainst: 1.5,
      cleanSheets: 1,
    },
    dataNote: null,
    ...overrides,
  }
}

function makeFixture(): WorldFixture {
  return {
    id: 'eng.1-1',
    eventId: '1',
    competitionId: 'eng.1',
    competitionName: 'English Premier League',
    competitionShortName: 'Premier League',
    continent: 'Europe',
    country: 'England',
    category: 'National League',
    round: null,
    date: '2026-12-30T19:30:00Z',
    dateKey: '2026-12-30',
    kickoffLabel: '21:30',
    status: 'pre',
    statusDetail: '21:30',
    venue: null,
    city: null,
    home: { id: '1', name: 'Home FC', shortName: 'Home FC', abbreviation: 'HOM', logo: '', form: '', record: null },
    away: { id: '2', name: 'Away FC', shortName: 'Away FC', abbreviation: 'AWY', logo: '', form: '', record: null },
    homeScore: null,
    awayScore: null,
  }
}

describe('worldwide football data architecture', () => {
  it('organizes verified competitions cleanly by continent, country, and category', () => {
    const summary = getCoverageSummary()
    expect(summary.total).toBe(WORLD_COMPETITIONS.length)
    expect(summary.complete + summary.partial + summary.unavailable).toBe(summary.total)
    expect(listContinents()).toContain('Europe')
    expect(listContinents()).toContain('Africa')
    expect(listCategories()).toContain('Domestic Cup')
    expect(listCategories()).toContain('Lower Division')

    const hierarchy = groupCompetitionsByHierarchy(WORLD_COMPETITIONS)
    expect(hierarchy.length).toBeGreaterThanOrEqual(6)
    const england = hierarchy
      .find((h) => h.continent === 'Europe')
      ?.countries.find((c) => c.country === 'England')
    expect(england?.competitions.length).toBeGreaterThanOrEqual(5)
  })

  it('supports search, filtering, and alphabetical sorting', () => {
    const cups = filterCompetitions({ category: 'Domestic Cup' })
    expect(cups.length).toBeGreaterThanOrEqual(5)
    expect(cups.every((c) => c.coverage === 'partial')).toBe(true)

    const southAfrica = filterCompetitions({ query: 'south africa' })
    expect(southAfrica.some((c) => c.id === 'rsa.1')).toBe(true)

    const az = filterCompetitions({ alphabetical: true })
    for (let i = 1; i < az.length; i++) {
      expect(az[i].name.localeCompare(az[i - 1].name)).toBeGreaterThanOrEqual(0)
    }
  })

  it('groups fixtures cleanly into sorted matchday buckets', () => {
    const f1 = makeFixture()
    const f2: WorldFixture = { ...f1, id: 'eng.1-2', eventId: '2', dateKey: '2026-12-31', date: '2026-12-31T15:00:00Z' }
    const groups = groupFixturesByMatchday([f2, f1])
    expect(groups.map((g) => g.key)).toEqual(['2026-12-30', '2026-12-31'])
  })

  it('produces coherent probability estimates and refuses sparse samples', () => {
    const baseStats: WorldMatchStats = {
      fixture: makeFixture(),
      homeStats: makeStats({}),
      awayStats: makeStats({ teamId: '2', teamName: 'Away FC', goalsScored: 6, goalsConceded: 8 }),
      headToHead: {
        available: false,
        summaryText: '',
        totalMeetings: 0,
        homeTeamWins: 0,
        draws: 0,
        awayTeamWins: 0,
        bttsCount: 0,
        over25Count: 0,
        meetings: [],
        unavailableReason: 'none',
      },
      matchStats: [],
      trends: [],
      unavailableFields: [],
      updatedAt: new Date().toISOString(),
      freshness: 'live',
    }

    const est = buildMatchProbabilityEstimate(baseStats)
    expect(est.available).toBe(true)
    expect(est.uncertaintyBandPct).toBe(9)
    expect((est.homeWinPct ?? 0) + (est.drawPct ?? 0) + (est.awayWinPct ?? 0)).toBeGreaterThanOrEqual(98)
    expect((est.homeWinPct ?? 0) + (est.drawPct ?? 0) + (est.awayWinPct ?? 0)).toBeLessThanOrEqual(102)

    const sparse = buildMatchProbabilityEstimate({
      ...baseStats,
      homeStats: makeStats({ sampleSize: 1 }),
    })
    expect(sparse.available).toBe(false)
    expect(sparse.homeWinPct).toBeNull()
  })

  it('rejects invalid slugs and event IDs in the data provider integration layer', async () => {
    const badSb = await fetchEspnScoreboardRaw('../../etc/passwd')
    expect(badSb.ok).toBe(false)
    expect(badSb.freshness).toBe('unavailable')

    const badSum = await fetchEspnSummaryRaw('eng.1', 'not-a-number')
    expect(badSum.ok).toBe(false)
    expect(badSum.freshness).toBe('unavailable')
  })
})
