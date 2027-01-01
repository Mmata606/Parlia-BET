import type { DataCompleteness, ModelVersionRecord, UncertaintyEstimate } from './types'
import { entropyBits, clampNum } from './math'
import type { Fixture } from '../types'

export const PPI_VERSION = 'PPI 3.0'
export const LEGACY_VERSION = 'PBL 2.4'

export const MODEL_REGISTRY: ModelVersionRecord[] = [
  {
    version: 'PPI 3.0-Ens',
    modelId: 'ppi-ensemble',
    label: 'PPI adaptive ensemble (calibrated)',
    releasedAt: '2026-12-30',
    status: 'active',
    rollbackTarget: false,
    summary: 'Inverse-loss weighted ensemble of Dynamic Elo, Dixon–Coles MLE, Bayesian Gamma–Poisson and regularised multinomial logit with held-out temperature calibration.',
  },
  {
    version: 'PPI 3.0',
    modelId: 'ppi-dixon-coles',
    label: 'Dixon–Coles log-link MLE',
    releasedAt: '2026-12-30',
    status: 'candidate',
    rollbackTarget: true,
    summary: 'L2-regularised online log-link Poisson with zero-sum league re-centering and feasible Dixon–Coles low-score correlation.',
  },
  {
    version: 'PPI 3.0-Bayes',
    modelId: 'ppi-bayes-poisson',
    label: 'Bayesian Gamma–Poisson',
    releasedAt: '2026-12-30',
    status: 'candidate',
    rollbackTarget: true,
    summary: 'Conjugate Gamma–Poisson venue-split model with opponent-adjusted form nudge and posterior log-goal uncertainty.',
  },
  {
    version: 'PBL 2.4',
    modelId: 'pbl-legacy',
    label: 'Legacy PBL matchday engine',
    releasedAt: '2026-12-28',
    status: 'baseline',
    rollbackTarget: true,
    summary: 'Original ParliaBet standings-derived Poisson model retained as rollback target and comparison baseline.',
  },
]

/**
 * Assesses data completeness & abstention eligibility for a live/snapshot fixture.
 * Flags low match counts, missing venue/form, and synthetic neutral fallback rows.
 */
export function assessFixtureDataQuality(
  fixture: Pick<Fixture, 'home' | 'away' | 'venue' | 'oddsLabel'>,
  dataMode: 'live' | 'snapshot' = 'live',
): DataCompleteness {
  const missingSignals: string[] = [
    'Shot-based xG (not in ESPN public feed)',
    'Pre-match injury / suspension probabilities',
  ]
  if (!fixture.venue) missingSignals.push('Venue name')
  if (!fixture.oddsLabel) missingSignals.push('Timestamped market-implied odds')

  const minPlayed = Math.min(fixture.home.played, fixture.away.played)
  const bothPlayed = fixture.home.played > 0 && fixture.away.played > 0
  const syntheticNeutral =
    (fixture.home.form === 'DDDDD' && fixture.home.played === 10 && fixture.home.points === 12) ||
    (fixture.away.form === 'DDDDD' && fixture.away.played === 10 && fixture.away.points === 12)

  let score = 0.72
  if (minPlayed >= 12) score += 0.14
  else if (minPlayed >= 6) score += 0.06
  else if (minPlayed >= 3) score -= 0.12
  else score -= 0.35

  if (fixture.venue) score += 0.04
  if (dataMode === 'snapshot') score -= 0.12
  if (syntheticNeutral) {
    score -= 0.28
    missingSignals.push('Table row missing — fallback neutral stats detected')
  }
  score = Number(clampNum(score, 0, 1).toFixed(2))

  const abstain = !bothPlayed || minPlayed < 2
  const abstainReason = !bothPlayed
    ? 'One or both teams have zero recorded league matches.'
    : minPlayed < 2
      ? 'Insufficient sample size (<2 matches played) for reliable strength estimation.'
      : syntheticNeutral
        ? null
        : null

  const label: DataCompleteness['label'] = abstain
    ? 'insufficient'
    : score >= 0.78
      ? 'strong'
      : score >= 0.58
        ? 'adequate'
        : 'limited'

  return {
    score,
    label,
    freshness: dataMode,
    missingSignals,
    abstain,
    abstainReason,
  }
}

export function computeFixtureUncertainty(
  probs: { home: number; draw: number; away: number },
  playedHome: number,
  playedAway: number,
  disagreement = 0.04,
): UncertaintyEstimate {
  const ent = entropyBits(probs)
  const vals = [probs.home, probs.draw, probs.away].sort((a, b) => b - a)
  const maxOutcomeGap = vals[0] - vals[1]
  const sigmaH = Math.sqrt(1 / Math.max(4, playedHome + 4)) * 0.48
  const sigmaA = Math.sqrt(1 / Math.max(4, playedAway + 4)) * 0.48

  const level: UncertaintyEstimate['level'] =
    disagreement >= 0.09 || ent >= 1.52 || Math.min(playedHome, playedAway) < 5
      ? 'high'
      : disagreement >= 0.05 || ent >= 1.40 || Math.min(playedHome, playedAway) < 10
        ? 'moderate'
        : 'low'

  return {
    expectedGoalsStdHome: Number(sigmaH.toFixed(3)),
    expectedGoalsStdAway: Number(sigmaA.toFixed(3)),
    entropyBits: Number(ent.toFixed(3)),
    maxOutcomeGap: Number(maxOutcomeGap.toFixed(3)),
    modelDisagreement: Number(disagreement.toFixed(3)),
    level,
  }
}
