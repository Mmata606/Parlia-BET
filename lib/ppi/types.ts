export type Outcome = 'home' | 'draw' | 'away'

export type ModelId =
  | 'baseline-freq'
  | 'baseline-elo'
  | 'baseline-poisson'
  | 'pbl-legacy'
  | 'ppi-dixon-coles'
  | 'ppi-bayes-poisson'
  | 'ppi-logistic'
  | 'ppi-ensemble'

export type CanonicalMatch = {
  id: string
  eventId: string
  league: string
  season: number
  kickoff: string
  dateKey: string // YYYY-MM-DD in Africa/Johannesburg (SAST)
  homeId: string
  homeTeam: string
  awayId: string
  awayTeam: string
  homeGoals: number | null
  awayGoals: number | null
  source: string
  // Optional genuine external signals (never fabricated when absent)
  shotXgHome?: number | null
  shotXgAway?: number | null
  marketOdds?: { home: number; draw: number; away: number; capturedAt: string } | null
  weather?: string | null
  venue?: string | null
}

export type ValidationIssueCode =
  | 'missing_id'
  | 'invalid_kickoff'
  | 'missing_team'
  | 'self_match'
  | 'invalid_goals'
  | 'duplicate_event'
  | 'duplicate_fixture_key'
  | 'invalid_xg'
  | 'invalid_odds'

export type ValidationIssue = {
  index: number
  matchId: string | null
  code: ValidationIssueCode
  message: string
}

export type DataQualityReport = {
  totalReceived: number
  validCount: number
  duplicateCount: number
  rejectedCount: number
  issues: ValidationIssue[]
  sources: string[]
  earliestKickoff: string | null
  latestKickoff: string | null
  leagues: Record<string, number>
  seasons: Record<string, number>
  hasGenuineShotXg: boolean
  hasMarketOdds: boolean
  generatedAt: string
}

export type Probabilities1X2 = {
  home: number
  draw: number
  away: number
}

export type ScorelineProbability = {
  home: number
  away: number
  probability: number
}

export type MarketDerivations = {
  probs1x2: Probabilities1X2
  doubleChance: {
    homeOrDraw: number
    homeOrAway: number
    awayOrDraw: number
  }
  dnb: {
    home: number
    away: number
  }
  bttsYes: number
  bttsNo: number
  over15: number
  over25: number
  over35: number
  under25: number
  under35: number
  homeToScore: number
  awayToScore: number
  homeCleanSheet: number
  awayCleanSheet: number
  homeWinToNil: number
  awayWinToNil: number
  homeOver15: number
  awayOver15: number
  tailMassCaptured: number
  topScorelines: ScorelineProbability[]
  matrixSum: number
  minCell: number
}

export type FeatureVector = {
  league: string
  homeId: string
  awayId: string
  homePlayed: number
  awayPlayed: number
  eloHome: number
  eloAway: number
  eloDiff: number
  adjFormHome: number | null
  adjFormAway: number | null
  restDaysHome: number | null
  restDaysAway: number | null
  congestion14Home: number
  congestion14Away: number
  h2hMeetings: number
  h2hHomeGoalDiff: number
  attackHome: number
  defenceHome: number
  attackAway: number
  defenceAway: number
  leagueHomeAvg: number
  leagueAwayAvg: number
  hasGenuineShotXg: boolean
}

export type UncertaintyEstimate = {
  expectedGoalsStdHome: number
  expectedGoalsStdAway: number
  entropyBits: number
  maxOutcomeGap: number
  modelDisagreement: number // mean absolute 1X2 spread across ensemble members
  level: 'low' | 'moderate' | 'high'
  ci90HomeWin?: [number, number]
  ci90Draw?: [number, number]
  ci90AwayWin?: [number, number]
}

export type DataCompleteness = {
  score: number // 0..1
  label: 'strong' | 'adequate' | 'limited' | 'insufficient'
  freshness: 'live' | 'snapshot' | 'historical'
  missingSignals: string[]
  abstain: boolean
  abstainReason: string | null
}

export type PpiForecast = {
  matchId: string
  modelId: ModelId
  modelVersion: string
  forecastTimestamp: string
  mode: 'pre-match' | 'live'
  lambdaHome: number
  lambdaAway: number
  goalEstimateSource: 'model-derived-from-goals' | 'shot-xg-blended'
  rho: number
  probs: Probabilities1X2
  markets: MarketDerivations
  uncertainty: UncertaintyEstimate
  dataQuality: DataCompleteness
  contributingFactors: string[]
  limitations: string[]
  memberForecasts?: Array<{
    modelId: ModelId
    weight: number
    probs: Probabilities1X2
  }>
}

export type TeamHistoryRecord = {
  matchId: string
  dateKey: string
  kickoffMs: number
  league: string
  opponentId: string
  venue: 'home' | 'away'
  goalsFor: number
  goalsAgainst: number
  points: 0 | 1 | 3
  opponentElo: number
}

export type HistoricalSampleForecast = {
  id: string
  kickoff: string
  dateKey: string
  league: string
  season: number
  homeTeam: string
  awayTeam: string
  homeGoals: number
  awayGoals: number
  outcome: Outcome
  probs: Probabilities1X2
  over25: number
  bttsYes: number
  lambdaHome: number
  lambdaAway: number
  logLoss: number
  brier: number
  correct: boolean
  modelId: ModelId
}

export type CalibrationBin = {
  binLabel: string
  rangeLow: number
  rangeHigh: number
  count: number
  meanPredicted: number
  observedFrequency: number
  absError: number
}

export type MetricSummary = {
  n: number
  coverage: number
  abstained: number
  logLoss1x2: number
  logLossCi95: [number, number]
  brier1x2: number
  brierCi95: [number, number]
  accuracy1x2: number
  accuracyCi95: [number, number]
  ece1x2: number
  brierOver25: number
  logLossOver25: number
  brierBtts: number
  logLossBtts: number
  goalMaeHome: number
  goalMaeAway: number
  goalRmseTotal: number
  avgRuntimeMsPerMatch: number
}

export type LeagueBreakdown = {
  league: string
  leagueName: string
  n: number
  logLoss1x2: number
  brier1x2: number
  accuracy1x2: number
  ece1x2: number
}

export type SeasonBreakdown = {
  season: number
  label: string
  n: number
  logLoss1x2: number
  brier1x2: number
  accuracy1x2: number
}

export type ModelComparisonEntry = {
  modelId: ModelId
  label: string
  family: string
  version: string
  metrics: MetricSummary
  deltaVsLegacyLogLoss: number
  deltaVsLegacyBrier: number
  deltaVsLegacyAccuracy: number
  promoted: boolean
  promotionReason: string
  byLeague: LeagueBreakdown[]
  bySeason: SeasonBreakdown[]
  calibrationBins: CalibrationBin[]
}

export type SplitInfo = {
  name: 'train' | 'validation' | 'calibration' | 'test'
  count: number
  startDate: string
  endDate: string
  share: number
}

export type EnsembleWeightInfo = {
  modelId: ModelId
  label: string
  rawValidationLogLoss: number
  weight: number
}

export type WalkForwardReport = {
  generatedAt: string
  datasetSource: string
  datasetFetchedAt: string
  totalRawMatches: number
  totalValidMatches: number
  rejectedMatches: number
  duplicateMatches: number
  splits: SplitInfo[]
  temperature: number
  ensembleWeights: EnsembleWeightInfo[]
  legacyBaselineId: ModelId
  bestModelId: ModelId
  activeModelId: ModelId
  models: ModelComparisonEntry[]
  sampleTestForecasts: HistoricalSampleForecast[]
  driftCheck: {
    status: 'stable' | 'watch' | 'drift-detected'
    recentWindowN: number
    recentLogLoss: number
    referenceLogLoss: number
    ratio: number
    note: string
  }
  totalRuntimeMs: number
  notes: string[]
}

export type ModelVersionRecord = {
  version: string
  modelId: ModelId
  label: string
  releasedAt: string
  status: 'active' | 'baseline' | 'candidate' | 'archived'
  rollbackTarget: boolean
  summary: string
}

export type SaltModuleEvaluation = {
  module: string
  documented: boolean
  implementedInV2: boolean
  applicableToParliaBet: 'offline-batch' | 'limited' | 'not-applicable'
  verdict: 'conditional-adapter' | 'defer' | 'reject'
  rationale: string
}

export type SaltBenchmarkReport = {
  evaluatedAt: string
  repository: string
  releaseTag: string
  wheelFilename: string
  wheelSha256: string
  licenseField: string
  pythonVersionTested: string
  hardwareProfile: string
  datasetSize: {
    cleanRows: number
    duplicateRows: number
    invalidRows: number
    totalInputRows: number
  }
  saltMeasurements: {
    importMs: number
    importThroughputRowsPerSec: number
    inserted: number
    duplicatesDetected: number
    rejectedInvalid: number
    reimportIdempotentDuplicates: number
    reimportMs: number
    summarizeColdMs: number
    summarizeCachedMs: number
    cachePutGetMs: number
    engineCsvScanMs: number
    bridgeStartupMs: number
    peakRssMb: number
  }
  nativeNodeMeasurements: {
    importMs: number
    importThroughputRowsPerSec: number
    inserted: number
    duplicatesDetected: number
    rejectedInvalid: number
    summarizeMs: number
    cachePutGetMs: number
    rssMb: number
    heapUsedMb: number
  }
  deploymentCompatibility: {
    windows11I5_8gbRam: string
    vercelServerless: string
    founderPcRequired: boolean
  }
  overallVerdict: 'conditional-offline-adapter' | 'native-primary'
  summary: string
  modules: SaltModuleEvaluation[]
}
