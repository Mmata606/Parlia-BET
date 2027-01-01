import { poissonPmf } from '../engine/poisson'
import { getWorldCompetition } from './directory'
import { fetchWorldMatchStats } from './stats'
import type {
  MatchProbabilityEstimate,
  WorldMatchAnalysis,
  WorldMatchStats,
} from './types'

// Module 4: Match Analysis Engine
// Pure deterministic statistical estimate layer reusing the existing Poisson PMF.
// Refuses to invent probabilities when verified history is missing.

const HOME_ADVANTAGE_FACTOR = 1.09
const LEAGUE_AVG_GOALS_PRIOR = 1.32
const MAX_LAMBDA = 3.6
const MIN_LAMBDA = 0.35

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function pct(prob: number): number {
  return Math.round(clamp(prob, 0, 1) * 100)
}

export function buildMatchProbabilityEstimate(
  stats: WorldMatchStats,
): MatchProbabilityEstimate {
  const h = stats.homeStats
  const a = stats.awayStats

  // Require at least 2 real completed matches per team to avoid fabricating reads.
  if (h.sampleSize < 2 || a.sampleSize < 2) {
    return {
      available: false,
      unavailableReason:
        'Insufficient verified recent match history to produce a statistical probability estimate (at least 2 completed matches per side are required).',
      sampleQuality: 'insufficient',
      uncertaintyBandPct: null,
      expectedHomeGoals: null,
      expectedAwayGoals: null,
      homeWinPct: null,
      drawPct: null,
      awayWinPct: null,
      bttsPct: null,
      over15Pct: null,
      over25Pct: null,
      over35Pct: null,
      topAngleLabel: null,
      topAnglePct: null,
      notes: [
        `${h.teamName} verified sample: ${h.sampleSize} recent match${h.sampleSize === 1 ? '' : 'es'}.`,
        `${a.teamName} verified sample: ${a.sampleSize} recent match${a.sampleSize === 1 ? '' : 'es'}.`,
      ],
      methodSummary:
        'Poisson goal-rate estimate weighted with a neutral prior to avoid overfitting small recent samples.',
    }
  }

  // Empirical Bayes shrinkage toward neutral league scoring rate (1.32 goals/team)
  const priorWeight = 3
  const hAttack = (h.goalsScored + priorWeight * LEAGUE_AVG_GOALS_PRIOR) / (h.sampleSize + priorWeight)
  const hDefense = (h.goalsConceded + priorWeight * LEAGUE_AVG_GOALS_PRIOR) / (h.sampleSize + priorWeight)
  const aAttack = (a.goalsScored + priorWeight * LEAGUE_AVG_GOALS_PRIOR) / (a.sampleSize + priorWeight)
  const aDefense = (a.goalsConceded + priorWeight * LEAGUE_AVG_GOALS_PRIOR) / (a.sampleSize + priorWeight)

  const homeLambda = clamp(
    ((hAttack + aDefense) / 2) * HOME_ADVANTAGE_FACTOR,
    MIN_LAMBDA,
    MAX_LAMBDA,
  )
  const awayLambda = clamp(
    ((aAttack + hDefense) / 2) / Math.sqrt(HOME_ADVANTAGE_FACTOR),
    MIN_LAMBDA,
    MAX_LAMBDA,
  )

  const hPmf = poissonPmf(homeLambda, 8)
  const aPmf = poissonPmf(awayLambda, 8)

  let homeWin = 0
  let draw = 0
  let awayWin = 0
  let btts = 0
  let over15 = 0
  let over25 = 0
  let over35 = 0

  for (let i = 0; i < hPmf.length; i++) {
    for (let j = 0; j < aPmf.length; j++) {
      const p = hPmf[i] * aPmf[j]
      if (i > j) homeWin += p
      else if (i === j) draw += p
      else awayWin += p
      if (i > 0 && j > 0) btts += p
      const total = i + j
      if (total >= 2) over15 += p
      if (total >= 3) over25 += p
      if (total >= 4) over35 += p
    }
  }

  const total1x2 = homeWin + draw + awayWin || 1
  homeWin /= total1x2
  draw /= total1x2
  awayWin /= total1x2

  const minSample = Math.min(h.sampleSize, a.sampleSize)
  const sampleQuality: MatchProbabilityEstimate['sampleQuality'] =
    minSample >= 5 ? 'standard' : 'limited'
  const uncertaintyBandPct = minSample >= 5 ? 9 : 13

  const candidates = [
    { label: `${h.teamName} win`, p: homeWin },
    { label: 'Draw', p: draw },
    { label: `${a.teamName} win`, p: awayWin },
    { label: 'Over 1.5 goals', p: over15 },
    { label: 'Both teams to score', p: btts },
    { label: 'Over 2.5 goals', p: over25 },
  ]
  const top = [...candidates].sort((x, y) => y.p - x.p)[0]

  const notes: string[] = [
    `Estimated from ${h.sampleSize} recent ${h.teamName} matches and ${a.sampleSize} recent ${a.teamName} matches, stabilized toward a neutral scoring baseline.`,
    `Uncertainty range: roughly ±${uncertaintyBandPct}% around headline probabilities due to recent-form sample size.`,
  ]
  if (h.leaguePosition !== null && a.leaguePosition !== null) {
    notes.push(
      `Current table positions: ${h.teamName} #${h.leaguePosition} (${h.leaguePoints ?? 0} pts) vs ${a.teamName} #${a.leaguePosition} (${a.leaguePoints ?? 0} pts).`,
    )
  }

  return {
    available: true,
    unavailableReason: null,
    sampleQuality,
    uncertaintyBandPct,
    expectedHomeGoals: Math.round(homeLambda * 100) / 100,
    expectedAwayGoals: Math.round(awayLambda * 100) / 100,
    homeWinPct: pct(homeWin),
    drawPct: pct(draw),
    awayWinPct: pct(awayWin),
    bttsPct: pct(btts),
    over15Pct: pct(over15),
    over25Pct: pct(over25),
    over35Pct: pct(over35),
    topAngleLabel: top.label,
    topAnglePct: pct(top.p),
    notes,
    methodSummary:
      'Independent Poisson goal estimate using verified recent goals for/against with neutral-rate shrinkage and a modest home adjustment. Estimates are informational only and carry no guarantee.',
  }
}

export async function getWorldMatchAnalysis(
  competitionId: string,
  eventId: string,
): Promise<WorldMatchAnalysis | null> {
  const competition = getWorldCompetition(competitionId)
  if (!competition) return null
  const stats = await fetchWorldMatchStats(competition, eventId)
  if (!stats) return null
  const estimate = buildMatchProbabilityEstimate(stats)
  return {
    competition,
    stats,
    estimate,
    updatedAt: stats.updatedAt,
  }
}
