import type {
  CalibrationBin,
  MarketDerivations,
  Outcome,
  Probabilities1X2,
  ScorelineProbability,
} from './types'

export const DEFAULT_MAX_GOALS = 15

// Precomputed log factorials up to k = 30 for numerically stable Poisson PMFs.
const LOG_FACT = new Float64Array(32)
for (let i = 2; i < LOG_FACT.length; i += 1) {
  LOG_FACT[i] = LOG_FACT[i - 1] + Math.log(i)
}

export function clampNum(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function safeProb(value: number, eps = 1e-12): number {
  return clampNum(value, eps, 1 - eps)
}

export function poissonPmfStable(lambda: number, maxGoals = DEFAULT_MAX_GOALS): number[] {
  const mu = clampNum(lambda, 1e-6, 12)
  const pmf = new Array<number>(maxGoals + 1)
  const logMu = Math.log(mu)
  let sum = 0
  for (let k = 0; k <= maxGoals; k += 1) {
    const p = Math.exp(-mu + k * logMu - LOG_FACT[k])
    pmf[k] = Number.isFinite(p) ? p : 0
    sum += pmf[k]
  }
  // Explicitly preserve upper tail mass in the final bucket so total = 1.
  const tail = Math.max(0, 1 - sum)
  pmf[maxGoals] += tail
  return pmf
}

/**
 * Computes the feasible Dixon-Coles low-score correlation parameter rho
 * ensuring tau(x, y) >= 0 for all four adjusted cells (0,0), (0,1), (1,0), (1,1).
 */
export function feasibleDixonColesRho(lambdaHome: number, lambdaAway: number, desiredRho: number): number {
  const l = Math.max(1e-4, lambdaHome)
  const m = Math.max(1e-4, lambdaAway)
  const lower = Math.max(-0.25, -1 / l + 1e-4, -1 / m + 1e-4)
  const upper = Math.min(0.25, 1 / (l * m) - 1e-4)
  if (lower >= upper) return 0
  return clampNum(desiredRho, lower, upper)
}

export function dixonColesTau(h: number, a: number, lambdaHome: number, lambdaAway: number, rho: number): number {
  if (rho === 0) return 1
  if (h === 0 && a === 0) return Math.max(0, 1 - lambdaHome * lambdaAway * rho)
  if (h === 0 && a === 1) return Math.max(0, 1 + lambdaHome * rho)
  if (h === 1 && a === 0) return Math.max(0, 1 + lambdaAway * rho)
  if (h === 1 && a === 1) return Math.max(0, 1 - rho)
  return 1
}

export function buildScoreMatrix(
  lambdaHome: number,
  lambdaAway: number,
  rho = 0,
  maxGoals = DEFAULT_MAX_GOALS,
): { matrix: number[][]; rhoUsed: number; tailMass: number; rawSum: number; minCell: number } {
  const homePmf = poissonPmfStable(lambdaHome, maxGoals)
  const awayPmf = poissonPmfStable(lambdaAway, maxGoals)
  const rhoUsed = rho === 0 ? 0 : feasibleDixonColesRho(lambdaHome, lambdaAway, rho)

  const matrix: number[][] = Array.from({ length: maxGoals + 1 }, () => new Array<number>(maxGoals + 1).fill(0))
  let rawSum = 0
  let minCell = Infinity

  for (let h = 0; h <= maxGoals; h += 1) {
    for (let a = 0; a <= maxGoals; a += 1) {
      const p = Math.max(0, homePmf[h] * awayPmf[a] * dixonColesTau(h, a, lambdaHome, lambdaAway, rhoUsed))
      matrix[h][a] = p
      rawSum += p
      if (p < minCell) minCell = p
    }
  }

  const tailMass = homePmf[maxGoals] + awayPmf[maxGoals] - homePmf[maxGoals] * awayPmf[maxGoals]
  const inv = rawSum > 0 ? 1 / rawSum : 0
  for (let h = 0; h <= maxGoals; h += 1) {
    for (let a = 0; a <= maxGoals; a += 1) {
      matrix[h][a] *= inv
    }
  }

  return { matrix, rhoUsed, tailMass, rawSum, minCell }
}

export function deriveMarketsFromMatrix(
  lambdaHome: number,
  lambdaAway: number,
  rho = 0,
  maxGoals = DEFAULT_MAX_GOALS,
): MarketDerivations {
  const { matrix, tailMass, minCell } = buildScoreMatrix(lambdaHome, lambdaAway, rho, maxGoals)

  let home = 0
  let draw = 0
  let away = 0
  let bttsYes = 0
  let over15 = 0
  let over25 = 0
  let over35 = 0
  let homeToScore = 0
  let awayToScore = 0
  let homeCleanSheet = 0
  let awayCleanSheet = 0
  let homeWinToNil = 0
  let awayWinToNil = 0
  let homeOver15 = 0
  let awayOver15 = 0
  let matrixSum = 0

  const scorelines: ScorelineProbability[] = []

  for (let h = 0; h <= maxGoals; h += 1) {
    for (let a = 0; a <= maxGoals; a += 1) {
      const p = matrix[h][a]
      matrixSum += p
      if (h > a) home += p
      else if (h === a) draw += p
      else away += p

      if (h > 0 && a > 0) bttsYes += p
      const total = h + a
      if (total >= 2) over15 += p
      if (total >= 3) over25 += p
      if (total >= 4) over35 += p
      if (h > 0) homeToScore += p
      if (a > 0) awayToScore += p
      if (a === 0) homeCleanSheet += p
      if (h === 0) awayCleanSheet += p
      if (h > a && a === 0) homeWinToNil += p
      if (a > h && h === 0) awayWinToNil += p
      if (h >= 2) homeOver15 += p
      if (a >= 2) awayOver15 += p

      if (h <= 6 && a <= 6) {
        scorelines.push({ home: h, away: a, probability: p })
      }
    }
  }

  scorelines.sort((x, y) => y.probability - x.probability)

  return {
    probs1x2: { home, draw, away },
    doubleChance: {
      homeOrDraw: home + draw,
      homeOrAway: home + away,
      awayOrDraw: away + draw,
    },
    dnb: {
      home: home + away > 0 ? home / (home + away) : 0.5,
      away: home + away > 0 ? away / (home + away) : 0.5,
    },
    bttsYes,
    bttsNo: Math.max(0, 1 - bttsYes),
    over15,
    over25,
    over35,
    under25: Math.max(0, 1 - over25),
    under35: Math.max(0, 1 - over35),
    homeToScore,
    awayToScore,
    homeCleanSheet,
    awayCleanSheet,
    homeWinToNil,
    awayWinToNil,
    homeOver15,
    awayOver15,
    tailMassCaptured: tailMass,
    topScorelines: scorelines.slice(0, 6),
    matrixSum,
    minCell,
  }
}

export function normalize1X2(probs: Probabilities1X2): Probabilities1X2 {
  const h = Math.max(1e-9, Number.isFinite(probs.home) ? probs.home : 1 / 3)
  const d = Math.max(1e-9, Number.isFinite(probs.draw) ? probs.draw : 1 / 3)
  const a = Math.max(1e-9, Number.isFinite(probs.away) ? probs.away : 1 / 3)
  const total = h + d + a
  return { home: h / total, draw: d / total, away: a / total }
}

/**
 * Temperature scaling for 3-class probabilities.
 * T > 1 softens overconfident predictions; T < 1 sharpens underconfident ones.
 */
export function applyTemperatureScaling(probs: Probabilities1X2, temperature: number): Probabilities1X2 {
  const t = clampNum(temperature, 0.4, 3.0)
  const p = normalize1X2(probs)
  const lh = Math.log(p.home) / t
  const ld = Math.log(p.draw) / t
  const la = Math.log(p.away) / t
  const m = Math.max(lh, ld, la)
  const eh = Math.exp(lh - m)
  const ed = Math.exp(ld - m)
  const ea = Math.exp(la - m)
  const s = eh + ed + ea
  return { home: eh / s, draw: ed / s, away: ea / s }
}

/**
 * Fits optimal temperature T on a calibration set by golden-section search
 * minimizing multiclass log loss.
 */
export function fitTemperature(samples: Array<{ probs: Probabilities1X2; outcome: Outcome }>): number {
  if (samples.length < 30) return 1.0
  const lossAt = (t: number) => {
    let total = 0
    for (const s of samples) {
      const cal = applyTemperatureScaling(s.probs, t)
      total -= Math.log(safeProb(cal[s.outcome]))
    }
    return total / samples.length
  }

  let lo = 0.5
  let hi = 2.2
  const phi = (Math.sqrt(5) - 1) / 2
  let c = hi - phi * (hi - lo)
  let d = lo + phi * (hi - lo)
  for (let i = 0; i < 28; i += 1) {
    if (lossAt(c) < lossAt(d)) hi = d
    else lo = c
    c = hi - phi * (hi - lo)
    d = lo + phi * (hi - lo)
  }
  return Number(((lo + hi) / 2).toFixed(4))
}

export function logLoss1X2(probs: Probabilities1X2, outcome: Outcome): number {
  return -Math.log(safeProb(probs[outcome]))
}

export function brier1X2(probs: Probabilities1X2, outcome: Outcome): number {
  const th = outcome === 'home' ? 1 : 0
  const td = outcome === 'draw' ? 1 : 0
  const ta = outcome === 'away' ? 1 : 0
  return (probs.home - th) ** 2 + (probs.draw - td) ** 2 + (probs.away - ta) ** 2
}

export function binaryLogLoss(prob: number, actual: boolean): number {
  const p = safeProb(prob)
  return -(actual ? Math.log(p) : Math.log(1 - p))
}

export function binaryBrier(prob: number, actual: boolean): number {
  const y = actual ? 1 : 0
  return (clampNum(prob, 0, 1) - y) ** 2
}

export function entropyBits(probs: Probabilities1X2): number {
  const p = normalize1X2(probs)
  const items = [p.home, p.draw, p.away]
  return -items.reduce((sum, x) => sum + (x > 0 ? x * Math.log2(x) : 0), 0)
}

export function meanAndCi95(values: number[]): [number, number] {
  if (values.length < 2) {
    const v = values[0] ?? 0
    return [v, v]
  }
  const n = values.length
  const mean = values.reduce((a, b) => a + b, 0) / n
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)
  const se = Math.sqrt(variance / n)
  return [mean - 1.96 * se, mean + 1.96 * se]
}

export function wilsonCi95(successes: number, n: number): [number, number] {
  if (n <= 0) return [0, 0]
  const z = 1.96
  const phat = successes / n
  const denom = 1 + (z * z) / n
  const center = (phat + (z * z) / (2 * n)) / denom
  const half = (z * Math.sqrt((phat * (1 - phat) + (z * z) / (4 * n)) / n)) / denom
  return [Math.max(0, center - half), Math.min(1, center + half)]
}

export function computeCalibrationBins(
  samples: Array<{ probs: Probabilities1X2; outcome: Outcome }>,
  binCount = 10,
): { bins: CalibrationBin[]; ece: number } {
  // Flatten all three outcome probabilities (3N binary calibration checks)
  const totalObs = samples.length * 3
  const counts = new Array<number>(binCount).fill(0)
  const predSum = new Array<number>(binCount).fill(0)
  const obsSum = new Array<number>(binCount).fill(0)

  for (const s of samples) {
    const entries: Array<[number, number]> = [
      [s.probs.home, s.outcome === 'home' ? 1 : 0],
      [s.probs.draw, s.outcome === 'draw' ? 1 : 0],
      [s.probs.away, s.outcome === 'away' ? 1 : 0],
    ]
    for (const [p, y] of entries) {
      const idx = Math.min(binCount - 1, Math.max(0, Math.floor(clampNum(p, 0, 1) * binCount)))
      counts[idx] += 1
      predSum[idx] += p
      obsSum[idx] += y
    }
  }

  let ece = 0
  const bins: CalibrationBin[] = []
  for (let i = 0; i < binCount; i += 1) {
    const low = i / binCount
    const high = (i + 1) / binCount
    const count = counts[i]
    const meanPredicted = count > 0 ? predSum[i] / count : (low + high) / 2
    const observedFrequency = count > 0 ? obsSum[i] / count : 0
    const absError = count > 0 ? Math.abs(meanPredicted - observedFrequency) : 0
    if (totalObs > 0 && count > 0) ece += (count / totalObs) * absError
    bins.push({
      binLabel: `${Math.round(low * 100)}–${Math.round(high * 100)}%`,
      rangeLow: low,
      rangeHigh: high,
      count,
      meanPredicted,
      observedFrequency,
      absError,
    })
  }

  return { bins, ece }
}

/** Deterministic PRNG (Mulberry32) for reproducible Monte Carlo simulation. */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function sampleStandardNormal(rng: () => number): number {
  const u1 = Math.max(1e-12, rng())
  const u2 = rng()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

/**
 * Deterministic Monte Carlo uncertainty propagation over log-goal rates.
 * Returns 90% credible intervals for 1X2 probabilities under parameter uncertainty.
 */
export function monteCarlo1X2Intervals(
  lambdaHome: number,
  lambdaAway: number,
  sigmaLogHome: number,
  sigmaLogAway: number,
  rho = 0,
  simulations = 250,
  seed = 20261230,
): {
  ci90HomeWin: [number, number]
  ci90Draw: [number, number]
  ci90AwayWin: [number, number]
  mean: Probabilities1X2
} {
  const rng = createSeededRng(seed)
  const hs: number[] = []
  const ds: number[] = []
  const as: number[] = []
  const logH = Math.log(clampNum(lambdaHome, 0.15, 6))
  const logA = Math.log(clampNum(lambdaAway, 0.15, 6))

  for (let i = 0; i < simulations; i += 1) {
    const lh = clampNum(Math.exp(logH + sampleStandardNormal(rng) * sigmaLogHome), 0.15, 6.5)
    const la = clampNum(Math.exp(logA + sampleStandardNormal(rng) * sigmaLogAway), 0.15, 6.5)
    const derived = deriveMarketsFromMatrix(lh, la, rho, 10)
    hs.push(derived.probs1x2.home)
    ds.push(derived.probs1x2.draw)
    as.push(derived.probs1x2.away)
  }

  const quantile = (arr: number[], q: number) => {
    const sorted = [...arr].sort((x, y) => x - y)
    const pos = Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))
    return sorted[pos]
  }
  const avg = (arr: number[]) => arr.reduce((x, y) => x + y, 0) / Math.max(1, arr.length)

  return {
    ci90HomeWin: [quantile(hs, 0.05), quantile(hs, 0.95)],
    ci90Draw: [quantile(ds, 0.05), quantile(ds, 0.95)],
    ci90AwayWin: [quantile(as, 0.05), quantile(as, 0.95)],
    mean: { home: avg(hs), draw: avg(ds), away: avg(as) },
  }
}

export function outcomeOfGoals(homeGoals: number, awayGoals: number): Outcome {
  if (homeGoals > awayGoals) return 'home'
  if (homeGoals < awayGoals) return 'away'
  return 'draw'
}
