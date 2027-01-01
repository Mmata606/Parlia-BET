import { LEAGUE_BY_SLUG } from '../leagues'
import { ContextFeatureTracker, validateAndNormalizeMatches, type RawHistoricalRecord } from './data-pipeline'
import {
  applyTemperatureScaling,
  binaryBrier,
  binaryLogLoss,
  brier1X2,
  computeCalibrationBins,
  fitTemperature,
  logLoss1X2,
  meanAndCi95,
  outcomeOfGoals,
  wilsonCi95,
} from './math'
import {
  BayesianPoissonModel,
  DixonColesModel,
  DynamicEloModel,
  HistoricalFrequencyModel,
  IndependentPoissonModel,
  LegacyPblEngineModel,
  RegularisedLogisticModel,
  combineProbabilities,
  type CandidatePrediction,
  type ForecastingModel,
} from './models'
import type {
  CanonicalMatch,
  EnsembleWeightInfo,
  HistoricalSampleForecast,
  LeagueBreakdown,
  MetricSummary,
  ModelComparisonEntry,
  ModelId,
  Outcome,
  SeasonBreakdown,
  SplitInfo,
  WalkForwardReport,
} from './types'

type EvalRecord = {
  match: CanonicalMatch
  outcome: Outcome
  prediction: CandidatePrediction
  runtimeMs: number
}

function summarizeRecords(records: EvalRecord[]): MetricSummary {
  const n = records.length
  if (n === 0) {
    return {
      n: 0,
      coverage: 0,
      abstained: 0,
      logLoss1x2: 0,
      logLossCi95: [0, 0],
      brier1x2: 0,
      brierCi95: [0, 0],
      accuracy1x2: 0,
      accuracyCi95: [0, 0],
      ece1x2: 0,
      brierOver25: 0,
      logLossOver25: 0,
      brierBtts: 0,
      logLossBtts: 0,
      goalMaeHome: 0,
      goalMaeAway: 0,
      goalRmseTotal: 0,
      avgRuntimeMsPerMatch: 0,
    }
  }

  const logLosses: number[] = []
  const briers: number[] = []
  let hits = 0
  let o25BrierSum = 0
  let o25LlSum = 0
  let bttsBrierSum = 0
  let bttsLlSum = 0
  let maeHSum = 0
  let maeASum = 0
  let totalSqErr = 0
  let rtSum = 0

  const calSamples: Array<{ probs: CandidatePrediction['probs']; outcome: Outcome }> = []

  for (const r of records) {
    const { homeGoals, awayGoals } = r.match
    const hg = homeGoals as number
    const ag = awayGoals as number
    const p = r.prediction.probs

    logLosses.push(logLoss1X2(p, r.outcome))
    briers.push(brier1X2(p, r.outcome))

    const predictedOutcome: Outcome =
      p.home >= p.draw && p.home >= p.away ? 'home' : p.away >= p.draw ? 'away' : 'draw'
    if (predictedOutcome === r.outcome) hits += 1

    const isOver25 = hg + ag >= 3
    const isBtts = hg > 0 && ag > 0
    o25BrierSum += binaryBrier(r.prediction.over25, isOver25)
    o25LlSum += binaryLogLoss(r.prediction.over25, isOver25)
    bttsBrierSum += binaryBrier(r.prediction.bttsYes, isBtts)
    bttsLlSum += binaryLogLoss(r.prediction.bttsYes, isBtts)

    maeHSum += Math.abs(hg - r.prediction.lambdaHome)
    maeASum += Math.abs(ag - r.prediction.lambdaAway)
    totalSqErr += (hg + ag - (r.prediction.lambdaHome + r.prediction.lambdaAway)) ** 2
    rtSum += r.runtimeMs
    calSamples.push({ probs: p, outcome: r.outcome })
  }

  const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length
  const { ece } = computeCalibrationBins(calSamples, 10)
  const llCi = meanAndCi95(logLosses)
  const brCi = meanAndCi95(briers)
  const accCi = wilsonCi95(hits, n)

  return {
    n,
    coverage: 1,
    abstained: 0,
    logLoss1x2: Number(mean(logLosses).toFixed(4)),
    logLossCi95: [Number(llCi[0].toFixed(4)), Number(llCi[1].toFixed(4))],
    brier1x2: Number(mean(briers).toFixed(4)),
    brierCi95: [Number(brCi[0].toFixed(4)), Number(brCi[1].toFixed(4))],
    accuracy1x2: Number((hits / n).toFixed(4)),
    accuracyCi95: [Number(accCi[0].toFixed(4)), Number(accCi[1].toFixed(4))],
    ece1x2: Number(ece.toFixed(4)),
    brierOver25: Number((o25BrierSum / n).toFixed(4)),
    logLossOver25: Number((o25LlSum / n).toFixed(4)),
    brierBtts: Number((bttsBrierSum / n).toFixed(4)),
    logLossBtts: Number((bttsLlSum / n).toFixed(4)),
    goalMaeHome: Number((maeHSum / n).toFixed(4)),
    goalMaeAway: Number((maeASum / n).toFixed(4)),
    goalRmseTotal: Number(Math.sqrt(totalSqErr / n).toFixed(4)),
    avgRuntimeMsPerMatch: Number((rtSum / n).toFixed(4)),
  }
}

function groupByLeague(records: EvalRecord[]): LeagueBreakdown[] {
  const buckets = new Map<string, EvalRecord[]>()
  for (const r of records) {
    const list = buckets.get(r.match.league) ?? []
    list.push(r)
    buckets.set(r.match.league, list)
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([league, list]) => {
      const s = summarizeRecords(list)
      return {
        league,
        leagueName: LEAGUE_BY_SLUG[league]?.shortName ?? league,
        n: s.n,
        logLoss1x2: s.logLoss1x2,
        brier1x2: s.brier1x2,
        accuracy1x2: s.accuracy1x2,
        ece1x2: s.ece1x2,
      }
    })
}

function groupBySeason(records: EvalRecord[]): SeasonBreakdown[] {
  const buckets = new Map<number, EvalRecord[]>()
  for (const r of records) {
    const list = buckets.get(r.match.season) ?? []
    list.push(r)
    buckets.set(r.match.season, list)
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([season, list]) => {
      const s = summarizeRecords(list)
      return {
        season,
        label: `${String(season).slice(2)}/${String(season + 1).slice(2)}`,
        n: s.n,
        logLoss1x2: s.logLoss1x2,
        brier1x2: s.brier1x2,
        accuracy1x2: s.accuracy1x2,
      }
    })
}

/**
 * Runs strict chronological walk-forward validation across all candidate models
 * with same-day SAST leakage guards and separate Train / Validation / Calibration / Test splits.
 */
export function runWalkForwardBacktest(
  rawRecords: RawHistoricalRecord[],
  meta: { datasetSource: string; datasetFetchedAt: string },
): WalkForwardReport {
  const totalStart = performance.now()
  const { matches, report: dq } = validateAndNormalizeMatches(rawRecords, meta.datasetSource)
  const played = matches.filter((m) => m.homeGoals !== null && m.awayGoals !== null)

  // Group strictly by Africa/Johannesburg calendar day so no same-day result leaks.
  const days: Array<{ dateKey: string; matches: CanonicalMatch[] }> = []
  for (const match of played) {
    const cur = days[days.length - 1]
    if (cur && cur.dateKey === match.dateKey) cur.matches.push(match)
    else days.push({ dateKey: match.dateKey, matches: [match] })
  }

  const nTotal = played.length
  const trainEnd = Math.floor(nTotal * 0.40)
  const valEnd = Math.floor(nTotal * 0.60)
  const calEnd = Math.floor(nTotal * 0.70)

  const splitBuckets: Record<'train' | 'validation' | 'calibration' | 'test', CanonicalMatch[]> = {
    train: played.slice(0, trainEnd),
    validation: played.slice(trainEnd, valEnd),
    calibration: played.slice(valEnd, calEnd),
    test: played.slice(calEnd),
  }

  const splits: SplitInfo[] = (['train', 'validation', 'calibration', 'test'] as const).map((name) => {
    const list = splitBuckets[name]
    return {
      name,
      count: list.length,
      startDate: list[0]?.dateKey ?? '',
      endDate: list[list.length - 1]?.dateKey ?? '',
      share: Number((list.length / Math.max(1, nTotal)).toFixed(3)),
    }
  })

  const eloTracker = new DynamicEloModel()
  const dcModel = new DixonColesModel()
  const bayesModel = new BayesianPoissonModel()
  const logitModel = new RegularisedLogisticModel()
  const freqModel = new HistoricalFrequencyModel()
  const poiModel = new IndependentPoissonModel()
  const legacyModel = new LegacyPblEngineModel()

  const models: ForecastingModel[] = [
    freqModel,
    eloTracker,
    poiModel,
    legacyModel,
    dcModel,
    bayesModel,
    logitModel,
  ]

  const context = new ContextFeatureTracker()
  const valPreds = new Map<ModelId, EvalRecord[]>()
  const calPreds = new Map<ModelId, EvalRecord[]>()
  const testPreds = new Map<ModelId, EvalRecord[]>()

  for (const model of models) {
    valPreds.set(model.id, [])
    calPreds.set(model.id, [])
    testPreds.set(model.id, [])
  }

  let matchIndex = 0
  const allIndices = new Map<string, { split: 'train' | 'validation' | 'calibration' | 'test'; outcome: Outcome }>()

  for (const day of days) {
    // Capture ALL pre-day predictions before applying ANY of the day's results.
    const dayPending = day.matches.map((match) => {
      const split: 'train' | 'validation' | 'calibration' | 'test' =
        matchIndex < trainEnd
          ? 'train'
          : matchIndex < valEnd
            ? 'validation'
            : matchIndex < calEnd
              ? 'calibration'
              : 'test'
      matchIndex += 1
      const outcome = outcomeOfGoals(match.homeGoals as number, match.awayGoals as number)
      allIndices.set(match.id, { split, outcome })

      const eloH = eloTracker.getRating(match.homeId)
      const eloA = eloTracker.getRating(match.awayId)
      const strH = dcModel.getTeamStrength(match.homeId)
      const strA = dcModel.getTeamStrength(match.awayId)
      const avgs = dcModel.getLeagueAverages(match.league)
      const features = context.buildFeatures(
        match,
        eloH,
        eloA,
        strH.attack,
        strH.defence,
        strA.attack,
        strA.defence,
        avgs.homeAvg,
        avgs.awayAvg,
      )

      const preds = models.map((model) => {
        const t0 = performance.now()
        const prediction = model.predict(match, features)
        const runtimeMs = performance.now() - t0
        return { model, prediction, runtimeMs }
      })

      return { match, outcome, split, features, eloH, eloA, preds }
    })

    // Record validation / calibration / test predictions.
    for (const item of dayPending) {
      const targetMap =
        item.split === 'validation'
          ? valPreds
          : item.split === 'calibration'
            ? calPreds
            : item.split === 'test'
              ? testPreds
              : null
      if (targetMap) {
        for (const p of item.preds) {
          targetMap.get(p.model.id)?.push({
            match: item.match,
            outcome: item.outcome,
            prediction: p.prediction,
            runtimeMs: p.runtimeMs,
          })
        }
      }
    }

    // Apply all day results ONLY after the full day's predictions are locked.
    for (const item of dayPending) {
      for (const model of models) {
        model.update(item.match, item.features)
      }
      context.record(item.match, item.eloH, item.eloA)
    }
  }

  // Fit ensemble weights on VALIDATION split only (inverse-excess-log-loss softmax).
  const ensembleCandidates: ModelId[] = ['baseline-elo', 'ppi-dixon-coles', 'ppi-bayes-poisson', 'ppi-logistic']
  const valLosses = ensembleCandidates.map((id) => {
    const records = valPreds.get(id) ?? []
    const s = summarizeRecords(records)
    return { modelId: id, label: models.find((m) => m.id === id)?.label ?? id, rawValidationLogLoss: s.logLoss1x2 }
  })
  const bestValLoss = Math.min(...valLosses.map((v) => v.rawValidationLogLoss))
  // Softmax weighting over negative validation log-loss gap (sharpness alpha=18).
  const rawWeights = valLosses.map((v) => Math.exp(-18 * (v.rawValidationLogLoss - bestValLoss)))
  const rawWeightSum = rawWeights.reduce((a, b) => a + b, 0)
  const ensembleWeights: EnsembleWeightInfo[] = valLosses.map((v, i) => ({
    ...v,
    weight: Number((rawWeights[i] / rawWeightSum).toFixed(4)),
  }))

  // Build uncalibrated ensemble predictions on calibration & test splits.
  const buildEnsembleRecords = (source: Map<ModelId, EvalRecord[]>, temperature = 1.0): EvalRecord[] => {
    const baseLen = source.get(ensembleCandidates[0])?.length ?? 0
    const out: EvalRecord[] = []
    for (let i = 0; i < baseLen; i += 1) {
      const ref = source.get(ensembleCandidates[0])![i]
      let lh = 0
      let la = 0
      let o25 = 0
      let btts = 0
      let rt = 0
      const items = ensembleWeights.map((ew) => {
        const rec = source.get(ew.modelId)![i]
        lh += ew.weight * rec.prediction.lambdaHome
        la += ew.weight * rec.prediction.lambdaAway
        o25 += ew.weight * rec.prediction.over25
        btts += ew.weight * rec.prediction.bttsYes
        rt += rec.runtimeMs
        return { probs: rec.prediction.probs, weight: ew.weight }
      })
      const rawProbs = combineProbabilities(items)
      const probs = temperature === 1.0 ? rawProbs : applyTemperatureScaling(rawProbs, temperature)
      out.push({
        match: ref.match,
        outcome: ref.outcome,
        prediction: { probs, lambdaHome: lh, lambdaAway: la, rho: -0.05, over25: o25, bttsYes: btts },
        runtimeMs: rt,
      })
    }
    return out
  }

  // Fit temperature scaling on CALIBRATION split only.
  const calEnsembleRaw = buildEnsembleRecords(calPreds, 1.0)
  const temperature = fitTemperature(calEnsembleRaw.map((r) => ({ probs: r.prediction.probs, outcome: r.outcome })))

  // Evaluate final calibrated ensemble on strictly UNSEEN test split.
  const testEnsemble = buildEnsembleRecords(testPreds, temperature)

  const legacySummary = summarizeRecords(testPreds.get('pbl-legacy') ?? [])

  const buildEntry = (
    modelId: ModelId,
    label: string,
    family: string,
    version: string,
    records: EvalRecord[],
  ): ModelComparisonEntry => {
    const metrics = summarizeRecords(records)
    const { bins } = computeCalibrationBins(records.map((r) => ({ probs: r.prediction.probs, outcome: r.outcome })), 10)
    const deltaLl = Number((metrics.logLoss1x2 - legacySummary.logLoss1x2).toFixed(4))
    const deltaBr = Number((metrics.brier1x2 - legacySummary.brier1x2).toFixed(4))
    const deltaAcc = Number((metrics.accuracy1x2 - legacySummary.accuracy1x2).toFixed(4))
    const isBaseline = modelId === 'pbl-legacy'
    const promoted = !isBaseline && deltaLl < 0 && deltaBr < 0
    const promotionReason = isBaseline
      ? 'Reference baseline (existing lib/engine)'
      : promoted
        ? `Beats legacy PBL on both log loss (${deltaLl}) and Brier (${deltaBr}) on unseen test data.`
        : `Does not beat legacy PBL on both primary proper scoring rules (ΔLL=${deltaLl}, ΔBrier=${deltaBr}).`

    return {
      modelId,
      label,
      family,
      version,
      metrics,
      deltaVsLegacyLogLoss: deltaLl,
      deltaVsLegacyBrier: deltaBr,
      deltaVsLegacyAccuracy: deltaAcc,
      promoted,
      promotionReason,
      byLeague: groupByLeague(records),
      bySeason: groupBySeason(records),
      calibrationBins: bins,
    }
  }

  const entries: ModelComparisonEntry[] = [
    ...models.map((m) => buildEntry(m.id, m.label, m.family, m.version, testPreds.get(m.id) ?? [])),
    buildEntry(
      'ppi-ensemble',
      'PPI adaptive ensemble (calibrated)',
      'PPI ensemble',
      `PPI 3.0-Ens (T=${temperature.toFixed(2)})`,
      testEnsemble,
    ),
  ].sort((a, b) => a.metrics.logLoss1x2 - b.metrics.logLoss1x2)

  const bestModel = entries[0]
  const activeModelId: ModelId = bestModel.promoted ? bestModel.modelId : 'pbl-legacy'

  // Drift monitor: compare final 150 unseen test matches vs full test reference.
  const recentWindow = testEnsemble.slice(-150)
  const recentSummary = summarizeRecords(recentWindow)
  const refLl = entries.find((e) => e.modelId === 'ppi-ensemble')?.metrics.logLoss1x2 ?? 1
  const ratio = refLl > 0 ? Number((recentSummary.logLoss1x2 / refLl).toFixed(3)) : 1
  const driftStatus: WalkForwardReport['driftCheck']['status'] =
    ratio > 1.12 ? 'drift-detected' : ratio > 1.05 ? 'watch' : 'stable'

  // Verified chronological sample of unseen test forecasts (most recent 40, never cherry-picked).
  const sampleTestForecasts: HistoricalSampleForecast[] = testEnsemble
    .slice(-40)
    .reverse()
    .map((r) => {
      const p = r.prediction.probs
      const pred: Outcome = p.home >= p.draw && p.home >= p.away ? 'home' : p.away >= p.draw ? 'away' : 'draw'
      return {
        id: r.match.id,
        kickoff: r.match.kickoff,
        dateKey: r.match.dateKey,
        league: r.match.league,
        season: r.match.season,
        homeTeam: r.match.homeTeam,
        awayTeam: r.match.awayTeam,
        homeGoals: r.match.homeGoals as number,
        awayGoals: r.match.awayGoals as number,
        outcome: r.outcome,
        probs: {
          home: Number(p.home.toFixed(4)),
          draw: Number(p.draw.toFixed(4)),
          away: Number(p.away.toFixed(4)),
        },
        over25: Number(r.prediction.over25.toFixed(4)),
        bttsYes: Number(r.prediction.bttsYes.toFixed(4)),
        lambdaHome: Number(r.prediction.lambdaHome.toFixed(2)),
        lambdaAway: Number(r.prediction.lambdaAway.toFixed(2)),
        logLoss: Number(logLoss1X2(p, r.outcome).toFixed(4)),
        brier: Number(brier1X2(p, r.outcome).toFixed(4)),
        correct: pred === r.outcome,
        modelId: 'ppi-ensemble',
      }
    })

  return {
    generatedAt: new Date().toISOString(),
    datasetSource: meta.datasetSource,
    datasetFetchedAt: meta.datasetFetchedAt,
    totalRawMatches: dq.totalReceived,
    totalValidMatches: dq.validCount,
    rejectedMatches: dq.rejectedCount,
    duplicateMatches: dq.duplicateCount,
    splits,
    temperature,
    ensembleWeights,
    legacyBaselineId: 'pbl-legacy',
    bestModelId: bestModel.modelId,
    activeModelId,
    models: entries,
    sampleTestForecasts,
    driftCheck: {
      status: driftStatus,
      recentWindowN: recentWindow.length,
      recentLogLoss: recentSummary.logLoss1x2,
      referenceLogLoss: refLl,
      ratio,
      note:
        driftStatus === 'stable'
          ? 'Recent out-of-sample log loss remains within 5% of the test-set reference.'
          : driftStatus === 'watch'
            ? 'Recent out-of-sample log loss is mildly elevated (5–12%); monitor next matchweek.'
            : 'Significant out-of-sample log loss drift (>12%); review calibration and retrain.',
    },
    totalRuntimeMs: Number((performance.now() - totalStart).toFixed(1)),
    notes: [
      'Strictly chronological walk-forward replay with Africa/Johannesburg same-day leakage guard.',
      'Ensemble weights are fit on the validation split only; temperature scaling is fit on the calibration split only.',
      'Test metrics reflect strictly unseen future matches (final 30% of timeline).',
      'Shot-based xG and timestamped closing market odds are NOT present in the free ESPN public feed and are not fabricated.',
    ],
  }
}
