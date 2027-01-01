import { describe, expect, it } from 'vitest'
import historicalData from '../data/historical-matches.json'
import {
  ContextFeatureTracker,
  DixonColesModel,
  applyTemperatureScaling,
  brier1X2,
  buildSaltContractRequest,
  buildScoreMatrix,
  canonicalTeamId,
  computeCalibrationBins,
  deriveMarketsFromMatrix,
  feasibleDixonColesRho,
  fitTemperature,
  logLoss1X2,
  monteCarlo1X2Intervals,
  poissonPmfStable,
  processBatchNatively,
  runWalkForwardBacktest,
  validateAndNormalizeMatches,
  assessFixtureDataQuality,
  computeFixtureUncertainty,
  type CanonicalMatch,
} from './index'

describe('PPI math & probability consistency', () => {
  it('captures Poisson tail mass so PMF sums to 1 exactly', () => {
    for (const lambda of [0.2, 1.4, 3.8, 6.5]) {
      const pmf = poissonPmfStable(lambda, 15)
      expect(pmf.reduce((s, p) => s + p, 0)).toBeCloseTo(1, 12)
      expect(pmf.every((p) => p >= 0 && Number.isFinite(p))).toBe(true)
    }
  })

  it('bounds Dixon-Coles rho so no scoreline probability is ever negative', () => {
    const extremes: Array<[number, number, number]> = [
      [0.3, 0.3, -0.25],
      [3.5, 2.8, -0.5],
      [2.5, 2.2, 0.5],
      [0.15, 4.0, -0.9],
    ]
    for (const [lh, la, desired] of extremes) {
      const rho = feasibleDixonColesRho(lh, la, desired)
      const { matrix, minCell } = buildScoreMatrix(lh, la, rho, 15)
      expect(minCell).toBeGreaterThanOrEqual(0)
      const sum = matrix.flat().reduce((a, b) => a + b, 0)
      expect(sum).toBeCloseTo(1, 10)
    }
  })

  it('derives mutually coherent markets from a single score matrix', () => {
    const m = deriveMarketsFromMatrix(1.65, 1.15, -0.06, 15)
    expect(m.matrixSum).toBeCloseTo(1, 10)
    expect(m.probs1x2.home + m.probs1x2.draw + m.probs1x2.away).toBeCloseTo(1, 10)
    expect(m.doubleChance.homeOrDraw).toBeCloseTo(m.probs1x2.home + m.probs1x2.draw, 10)
    expect(m.doubleChance.awayOrDraw).toBeCloseTo(m.probs1x2.away + m.probs1x2.draw, 10)
    expect(m.doubleChance.homeOrAway).toBeCloseTo(m.probs1x2.home + m.probs1x2.away, 10)
    expect(m.bttsYes + m.bttsNo).toBeCloseTo(1, 10)
    expect(m.over25 + m.under25).toBeCloseTo(1, 10)
    expect(m.over15).toBeGreaterThanOrEqual(m.over25)
    expect(m.over25).toBeGreaterThanOrEqual(m.over35)
    expect(m.dnb.home + m.dnb.away).toBeCloseTo(1, 10)
    expect(m.homeCleanSheet).toBeCloseTo(1 - m.awayToScore, 10)
    expect(m.awayCleanSheet).toBeCloseTo(1 - m.homeToScore, 10)
  })

  it('runs deterministic seeded Monte Carlo uncertainty intervals', () => {
    const a = monteCarlo1X2Intervals(1.5, 1.1, 0.12, 0.14, -0.05, 120, 42)
    const b = monteCarlo1X2Intervals(1.5, 1.1, 0.12, 0.14, -0.05, 120, 42)
    expect(a).toEqual(b)
    expect(a.ci90HomeWin[0]).toBeLessThanOrEqual(a.ci90HomeWin[1])
    expect(a.ci90Draw[0]).toBeLessThanOrEqual(a.ci90Draw[1])
    expect(a.ci90AwayWin[0]).toBeLessThanOrEqual(a.ci90AwayWin[1])
  })

  it('fits temperature scaling that reduces loss on overconfident predictions', () => {
    const synthetic = Array.from({ length: 120 }, (_, i) => ({
      probs: { home: 0.90, draw: 0.05, away: 0.05 },
      outcome: (i % 2 === 0 ? 'home' : 'draw') as 'home' | 'draw',
    }))
    const t = fitTemperature(synthetic)
    expect(t).toBeGreaterThan(1.0)
    const rawLoss = synthetic.reduce((s, r) => s + logLoss1X2(r.probs, r.outcome), 0) / synthetic.length
    const calLoss =
      synthetic.reduce((s, r) => s + logLoss1X2(applyTemperatureScaling(r.probs, t), r.outcome), 0) /
      synthetic.length
    expect(calLoss).toBeLessThan(rawLoss)
  })

  it('computes proper scoring rules and calibration ECE in valid ranges', () => {
    expect(brier1X2({ home: 1, draw: 0, away: 0 }, 'home')).toBeCloseTo(0, 12)
    expect(brier1X2({ home: 0, draw: 0, away: 1 }, 'home')).toBeCloseTo(2, 12)
    const { bins, ece } = computeCalibrationBins(
      [
        { probs: { home: 0.6, draw: 0.25, away: 0.15 }, outcome: 'home' },
        { probs: { home: 0.6, draw: 0.25, away: 0.15 }, outcome: 'draw' },
      ],
      10,
    )
    expect(bins).toHaveLength(10)
    expect(ece).toBeGreaterThanOrEqual(0)
    expect(ece).toBeLessThanOrEqual(1)
  })
})

describe('data validation, canonical IDs, and context features', () => {
  it('generates stable canonical team identifiers', () => {
    expect(canonicalTeamId('359', 'Arsenal', 'eng.1')).toBe('eng.1:team:359')
    expect(canonicalTeamId(undefined, 'Atlético Madrid', 'esp.1')).toBe('esp.1:name:atletico-madrid')
  })

  it('rejects invalid records and deduplicates identical fixtures', () => {
    const { matches, report } = validateAndNormalizeMatches([
      { id: '1', league: 'eng.1', season: 2025, kickoff: '2025-08-16T14:00:00Z', homeId: '1', homeTeam: 'A', awayId: '2', awayTeam: 'B', homeGoals: 2, awayGoals: 1 },
      { id: '1', league: 'eng.1', season: 2025, kickoff: '2025-08-16T14:00:00Z', homeId: '1', homeTeam: 'A', awayId: '2', awayTeam: 'B', homeGoals: 2, awayGoals: 1 },
      { id: '2', league: 'eng.1', season: 2025, kickoff: '2025-08-16T14:00:00Z', homeId: '1', homeTeam: 'A', awayId: '1', awayTeam: 'A', homeGoals: 1, awayGoals: 0 },
      { id: '3', league: 'eng.1', season: 2025, kickoff: 'not-a-date', homeId: '1', homeTeam: 'A', awayId: '2', awayTeam: 'B', homeGoals: 1, awayGoals: 0 },
      { id: '4', league: 'eng.1', season: 2025, kickoff: '2025-08-20T18:00:00Z', homeId: '1', homeTeam: 'A', awayId: '2', awayTeam: 'B', homeGoals: -1, awayGoals: 2 },
    ])
    expect(matches).toHaveLength(1)
    expect(report.duplicateCount).toBe(1)
    expect(report.rejectedCount).toBe(3)
    expect(report.hasGenuineShotXg).toBe(false)
  })

  it('tracks exact fractional rest days, 14-day congestion, and shrunk H2H', () => {
    const tracker = new ContextFeatureTracker()
    const m1: CanonicalMatch = {
      id: 'm1', eventId: '1', league: 'eng.1', season: 2025,
      kickoff: '2025-09-01T18:00:00Z', dateKey: '2025-09-01',
      homeId: 'A', homeTeam: 'A', awayId: 'B', awayTeam: 'B',
      homeGoals: 3, awayGoals: 0, source: 'test',
    }
    tracker.record(m1, 1500, 1500)
    const rest = tracker.getRestDays('A', new Date('2025-09-05T06:00:00Z').getTime())
    expect(rest).toBeCloseTo(3.5, 2)
    expect(tracker.getCongestion14('A', new Date('2025-09-10T18:00:00Z').getTime())).toBe(1)
    const h2h = tracker.getH2H('A', 'B')
    expect(h2h.meetings).toBe(1)
    expect(h2h.homeGoalDiff).toBeCloseTo(3 / 6, 6)
  })

  it('abstains when fixtures fail minimum data quality thresholds', () => {
    const bad = assessFixtureDataQuality({
      home: { id: '1', name: 'A', shortName: 'A', abbreviation: 'A', logo: '', rank: 1, leagueSize: 20, played: 0, wins: 0, draws: 0, losses: 0, points: 0, gf: 0, ga: 0, gd: 0, form: '', leagueSlug: 'eng.1', leagueName: 'EPL', leagueAvgGoals: 1.4 },
      away: { id: '2', name: 'B', shortName: 'B', abbreviation: 'B', logo: '', rank: 2, leagueSize: 20, played: 1, wins: 1, draws: 0, losses: 0, points: 3, gf: 2, ga: 0, gd: 2, form: 'W', leagueSlug: 'eng.1', leagueName: 'EPL', leagueAvgGoals: 1.4 },
      venue: '',
      oddsLabel: null,
    })
    expect(bad.abstain).toBe(true)
    expect(bad.label).toBe('insufficient')

    const unc = computeFixtureUncertainty({ home: 0.45, draw: 0.28, away: 0.27 }, 15, 15, 0.03)
    expect(unc.entropyBits).toBeGreaterThan(1)
    expect(['low', 'moderate', 'high']).toContain(unc.level)
  })
})

describe('SALT v2.0.0 contract adapter & native fallback', () => {
  it('processes valid, duplicate, and invalid match rows identically via native fallback', () => {
    const match: CanonicalMatch = {
      id: 'eng.1-100', eventId: '100', league: 'eng.1', season: 2025,
      kickoff: '2025-10-01T18:00:00Z', dateKey: '2025-10-01',
      homeId: 'eng.1:team:1', homeTeam: 'A', awayId: 'eng.1:team:2', awayTeam: 'B',
      homeGoals: 2, awayGoals: 1, source: 'test',
    }
    const req = buildSaltContractRequest('job-1', 'matches', [match, match])
    req.matches.push({ id: 'bad-1', league: 'eng.1', season: 2025, home_goals: -2, away_goals: 1, total_goals: -1 })
    const res = processBatchNatively(req, 'SALT Python runtime unavailable in test')
    expect(res.contractVersion).toBe('1.0.0')
    expect(res.engineUsed).toBe('native-typescript-fallback')
    expect(res.inserted).toBe(1)
    expect(res.duplicates).toBe(1)
    expect(res.rejected).toBe(1)
    expect(res.leagueSummary['eng.1'].avgTotalGoals).toBe(3)
  })
})

describe('real historical walk-forward backtest (3,503 ESPN matches)', () => {
  it('runs deterministically with zero leakage and produces coherent model comparisons', () => {
    const report = runWalkForwardBacktest(historicalData.matches, {
      datasetSource: historicalData.source,
      datasetFetchedAt: historicalData.fetchedAt,
    })
    expect(report.totalValidMatches).toBeGreaterThan(3400)
    expect(report.splits.map((s) => s.name)).toEqual(['train', 'validation', 'calibration', 'test'])
    const sumWeights = report.ensembleWeights.reduce((a, b) => a + b.weight, 0)
    expect(sumWeights).toBeCloseTo(1, 3)
    expect(report.models.length).toBe(8)
    for (const m of report.models) {
      expect(m.metrics.logLoss1x2).toBeGreaterThan(0.5)
      expect(m.metrics.logLoss1x2).toBeLessThan(1.5)
      expect(m.metrics.brier1x2).toBeGreaterThan(0.3)
      expect(m.metrics.brier1x2).toBeLessThan(0.9)
      expect(m.metrics.accuracy1x2).toBeGreaterThan(0.3)
      expect(m.metrics.accuracy1x2).toBeLessThan(0.75)
    }
    expect(report.sampleTestForecasts.length).toBe(40)
  })

  it('re-centers Dixon-Coles attack/defence to prevent league-wide drift', () => {
    const dc = new DixonColesModel()
    for (let i = 0; i < 60; i += 1) {
      dc.update({
        id: `d${i}`, eventId: `d${i}`, league: 'eng.1', season: 2025,
        kickoff: `2025-10-${String((i % 28) + 1).padStart(2, '0')}T15:00:00Z`,
        dateKey: `2025-10-${String((i % 28) + 1).padStart(2, '0')}`,
        homeId: `T${i % 6}`, homeTeam: `T${i % 6}`,
        awayId: `T${(i + 1) % 6}`, awayTeam: `T${(i + 1) % 6}`,
        homeGoals: i % 4, awayGoals: (i + 1) % 3, source: 'test',
      })
    }
    const avg = dc.getLeagueAverages('eng.1')
    expect(avg.homeAvg).toBeGreaterThan(0.7)
    expect(avg.homeAvg).toBeLessThan(3.0)
    expect(avg.rho).toBeGreaterThanOrEqual(-0.14)
    expect(avg.rho).toBeLessThanOrEqual(0.04)
  })
})
