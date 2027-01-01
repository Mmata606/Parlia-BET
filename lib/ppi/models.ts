import {
  EloIndicator,
  GoalStrengthIndicator,
  predictMatch as legacyPredictMatch,
} from '../engine'
import {
  clampNum,
  deriveMarketsFromMatrix,
  normalize1X2,
  safeProb,
} from './math'
import type {
  CanonicalMatch,
  FeatureVector,
  ModelId,
  Outcome,
  Probabilities1X2,
} from './types'

export type CandidatePrediction = {
  probs: Probabilities1X2
  lambdaHome: number
  lambdaAway: number
  rho: number
  over25: number
  bttsYes: number
  sigmaLogHome?: number
  sigmaLogAway?: number
}

export interface ForecastingModel {
  readonly id: ModelId
  readonly label: string
  readonly family: string
  readonly version: string
  predict(match: CanonicalMatch, features?: FeatureVector): CandidatePrediction
  update(match: CanonicalMatch, features?: FeatureVector): void
}

function outcomeOf(match: CanonicalMatch): Outcome | null {
  if (match.homeGoals === null || match.awayGoals === null) return null
  if (match.homeGoals > match.awayGoals) return 'home'
  if (match.homeGoals < match.awayGoals) return 'away'
  return 'draw'
}

/** 1. Historical Frequency Baseline (expanding per-league & global averages) */
export class HistoricalFrequencyModel implements ForecastingModel {
  readonly id: ModelId = 'baseline-freq'
  readonly label = 'Historical frequency'
  readonly family = 'Baseline'
  readonly version = 'BASE 1.0'

  private counts = new Map<string, { n: number; h: number; d: number; a: number; hg: number; ag: number }>()
  private global = { n: 0, h: 0, d: 0, a: 0, hg: 0, ag: 0 }

  private statsFor(league: string) {
    const l = this.counts.get(league)
    const gN = this.global.n
    const priorH = gN > 0 ? this.global.h / gN : 0.44
    const priorD = gN > 0 ? this.global.d / gN : 0.26
    const priorA = gN > 0 ? this.global.a / gN : 0.30
    const priorHg = gN > 0 ? this.global.hg / gN : 1.48
    const priorAg = gN > 0 ? this.global.ag / gN : 1.22

    const k = 30
    const n = l?.n ?? 0
    return {
      probs: normalize1X2({
        home: ((l?.h ?? 0) + k * priorH) / (n + k),
        draw: ((l?.d ?? 0) + k * priorD) / (n + k),
        away: ((l?.a ?? 0) + k * priorA) / (n + k),
      }),
      lambdaHome: ((l?.hg ?? 0) + k * priorHg) / (n + k),
      lambdaAway: ((l?.ag ?? 0) + k * priorAg) / (n + k),
    }
  }

  predict(match: CanonicalMatch): CandidatePrediction {
    const s = this.statsFor(match.league)
    const m = deriveMarketsFromMatrix(s.lambdaHome, s.lambdaAway, 0, 12)
    return {
      probs: s.probs,
      lambdaHome: s.lambdaHome,
      lambdaAway: s.lambdaAway,
      rho: 0,
      over25: m.over25,
      bttsYes: m.bttsYes,
    }
  }

  update(match: CanonicalMatch): void {
    const o = outcomeOf(match)
    if (!o || match.homeGoals === null || match.awayGoals === null) return
    const l = this.counts.get(match.league) ?? { n: 0, h: 0, d: 0, a: 0, hg: 0, ag: 0 }
    l.n += 1
    this.global.n += 1
    if (o === 'home') { l.h += 1; this.global.h += 1 }
    else if (o === 'draw') { l.d += 1; this.global.d += 1 }
    else { l.a += 1; this.global.a += 1 }
    l.hg += match.homeGoals
    l.ag += match.awayGoals
    this.global.hg += match.homeGoals
    this.global.ag += match.awayGoals
    this.counts.set(match.league, l)
  }
}

/** 2. Dynamic Elo Baseline (margin-of-victory + adaptive K + draw model) */
export class DynamicEloModel implements ForecastingModel {
  readonly id: ModelId = 'baseline-elo'
  readonly label = 'Dynamic Elo'
  readonly family = 'Rating baseline'
  readonly version = 'ELO 2.0'

  private ratings = new Map<string, number>()
  private games = new Map<string, number>()
  private leagueHomeAdv = new Map<string, number>()
  private drawRate = 0.26
  private totalMatches = 0
  private totalDraws = 0

  getRating(teamId: string): number {
    return this.ratings.get(teamId) ?? 1500
  }

  getHomeAdv(league: string): number {
    return this.leagueHomeAdv.get(league) ?? 55
  }

  predict(match: CanonicalMatch): CandidatePrediction {
    const rH = this.getRating(match.homeId)
    const rA = this.getRating(match.awayId)
    const ha = this.getHomeAdv(match.league)
    const diff = rH + ha - rA

    // Davidson-style draw probability peaking near equal strength.
    const baseExpected = 1 / (1 + 10 ** (-diff / 400))
    const closeness = Math.exp(-((diff / 260) ** 2))
    const draw = clampNum(this.drawRate * (0.55 + 0.72 * closeness), 0.14, 0.36)
    const home = clampNum((1 - draw) * baseExpected, 0.02, 0.96)
    const away = clampNum(1 - draw - home, 0.02, 0.96)
    const probs = normalize1X2({ home, draw, away })

    // Derive expected goals consistent with Elo diff for Over/BTTS comparison.
    const tilt = Math.exp(clampNum(diff / 950, -0.75, 0.75))
    const lambdaHome = clampNum(1.42 * tilt, 0.35, 4.2)
    const lambdaAway = clampNum(1.18 / tilt, 0.25, 3.8)
    const m = deriveMarketsFromMatrix(lambdaHome, lambdaAway, 0, 12)
    return {
      probs,
      lambdaHome,
      lambdaAway,
      rho: 0,
      over25: m.over25,
      bttsYes: m.bttsYes,
    }
  }

  update(match: CanonicalMatch): void {
    const o = outcomeOf(match)
    if (!o || match.homeGoals === null || match.awayGoals === null) return
    const rH = this.getRating(match.homeId)
    const rA = this.getRating(match.awayId)
    const ha = this.getHomeAdv(match.league)
    const expectedHome = 1 / (1 + 10 ** ((rA - (rH + ha)) / 400))
    const actual = o === 'home' ? 1 : o === 'draw' ? 0.5 : 0

    // Adaptive K: faster convergence for low-sample teams, steadier for established sides.
    const nH = this.games.get(match.homeId) ?? 0
    const nA = this.games.get(match.awayId) ?? 0
    const baseK = (nH < 10 || nA < 10) ? 28 : 18
    const gd = Math.abs(match.homeGoals - match.awayGoals)
    const mov = gd <= 1 ? 1 : 1 + Math.log(gd) * 0.45

    const delta = baseK * mov * (actual - expectedHome)
    this.ratings.set(match.homeId, rH + delta)
    this.ratings.set(match.awayId, rA - delta)
    this.games.set(match.homeId, nH + 1)
    this.games.set(match.awayId, nA + 1)

    // Slow adaptive league home advantage estimate.
    this.leagueHomeAdv.set(match.league, clampNum(ha + 2.2 * (actual - expectedHome), 20, 95))
    this.totalMatches += 1
    if (o === 'draw') this.totalDraws += 1
    this.drawRate = clampNum((this.totalDraws + 26) / (this.totalMatches + 100), 0.18, 0.34)
  }
}

/** 3. Independent Poisson Baseline (no Elo double-counting, no Dixon-Coles) */
export class IndependentPoissonModel implements ForecastingModel {
  readonly id: ModelId = 'baseline-poisson'
  readonly label = 'Independent Poisson'
  readonly family = 'Goal baseline'
  readonly version = 'POI 1.0'

  private attack = new Map<string, number>()
  private defence = new Map<string, number>()
  private leagueHomeAvg = new Map<string, number>()
  private leagueAwayAvg = new Map<string, number>()

  predict(match: CanonicalMatch): CandidatePrediction {
    const aH = this.attack.get(match.homeId) ?? 0
    const dH = this.defence.get(match.homeId) ?? 0
    const aA = this.attack.get(match.awayId) ?? 0
    const dA = this.defence.get(match.awayId) ?? 0
    const hAvg = this.leagueHomeAvg.get(match.league) ?? 1.48
    const aAvg = this.leagueAwayAvg.get(match.league) ?? 1.22

    const lambdaHome = clampNum(hAvg * Math.exp(aH + dA), 0.25, 4.8)
    const lambdaAway = clampNum(aAvg * Math.exp(aA + dH), 0.20, 4.2)
    const m = deriveMarketsFromMatrix(lambdaHome, lambdaAway, 0, 14)
    return {
      probs: m.probs1x2,
      lambdaHome,
      lambdaAway,
      rho: 0,
      over25: m.over25,
      bttsYes: m.bttsYes,
    }
  }

  update(match: CanonicalMatch): void {
    if (match.homeGoals === null || match.awayGoals === null) return
    const hAvg = this.leagueHomeAvg.get(match.league) ?? 1.48
    const aAvg = this.leagueAwayAvg.get(match.league) ?? 1.22
    const aH = this.attack.get(match.homeId) ?? 0
    const dH = this.defence.get(match.homeId) ?? 0
    const aA = this.attack.get(match.awayId) ?? 0
    const dA = this.defence.get(match.awayId) ?? 0

    const muH = clampNum(hAvg * Math.exp(aH + dA), 0.25, 4.8)
    const muA = clampNum(aAvg * Math.exp(aA + dH), 0.20, 4.2)
    const lr = 0.045
    const l2 = 0.015

    this.attack.set(match.homeId, clampNum(aH + lr * (match.homeGoals - muH - l2 * aH), -1.1, 1.1))
    this.defence.set(match.awayId, clampNum(dA + lr * (match.homeGoals - muH - l2 * dA), -1.1, 1.1))
    this.attack.set(match.awayId, clampNum(aA + lr * (match.awayGoals - muA - l2 * aA), -1.1, 1.1))
    this.defence.set(match.homeId, clampNum(dH + lr * (match.awayGoals - muA - l2 * dH), -1.1, 1.1))

    this.leagueHomeAvg.set(match.league, clampNum(hAvg + 0.008 * (match.homeGoals - hAvg), 0.9, 2.2))
    this.leagueAwayAvg.set(match.league, clampNum(aAvg + 0.008 * (match.awayGoals - aAvg), 0.7, 1.9))
  }
}

/** 4. Wrapper around the EXISTING ParliaBet lib/engine (zero duplication!) */
export class LegacyPblEngineModel implements ForecastingModel {
  readonly id: ModelId = 'pbl-legacy'
  readonly label = 'Legacy PBL engine'
  readonly family = 'Current baseline'
  readonly version = 'PBL 2.4 (engine)'

  private elo = new EloIndicator()
  private gs = new GoalStrengthIndicator()

  predict(match: CanonicalMatch): CandidatePrediction {
    const dt = new Date(match.kickoff)
    const pred = legacyPredictMatch({
      eloHome: this.elo.value(match.homeId, dt),
      eloAway: this.elo.value(match.awayId, dt),
      home: this.gs.value(match.homeId, dt),
      away: this.gs.value(match.awayId, dt),
      homeAvg: this.gs.leagueHomeAvg,
      awayAvg: this.gs.leagueAwayAvg,
    })
    const m = deriveMarketsFromMatrix(pred.expectedHomeGoals, pred.expectedAwayGoals, 0, 12)
    return {
      probs: normalize1X2({ home: pred.home, draw: pred.draw, away: pred.away }),
      lambdaHome: pred.expectedHomeGoals,
      lambdaAway: pred.expectedAwayGoals,
      rho: 0,
      over25: m.over25,
      bttsYes: m.bttsYes,
    }
  }

  update(match: CanonicalMatch): void {
    const m = {
      id: match.id,
      kickoff: match.kickoff,
      homeTeam: match.homeId,
      awayTeam: match.awayId,
      homeGoals: match.homeGoals,
      awayGoals: match.awayGoals,
    }
    this.elo.update(m)
    this.gs.update(m)
  }
}

/**
 * 5. Upgraded Dixon-Coles Log-Link Regularised Online MLE
 * Features:
 * - Zero-sum re-centering per league (prevents rating drift)
 * - Per-league home advantage log-intercept & base scoring rate
 * - L2 ridge penalty (Bayesian Gaussian prior on log parameters)
 * - Online empirical estimate of feasible low-score correlation rho
 */
export class DixonColesModel implements ForecastingModel {
  readonly id: ModelId = 'ppi-dixon-coles'
  readonly label = 'Dixon–Coles MLE'
  readonly family = 'PPI goal model'
  readonly version = 'PPI 3.0'

  private attack = new Map<string, number>()
  private defence = new Map<string, number>()
  private leagueTeams = new Map<string, Set<string>>()
  private leagueIntercept = new Map<string, number>()
  private leagueHomeAdv = new Map<string, number>()
  private leagueRho = new Map<string, number>()
  private seenMatches = 0

  getTeamStrength(teamId: string): { attack: number; defence: number } {
    return {
      attack: Math.exp(this.attack.get(teamId) ?? 0),
      defence: Math.exp(this.defence.get(teamId) ?? 0),
    }
  }

  getLeagueAverages(league: string): { homeAvg: number; awayAvg: number; rho: number } {
    const base = this.leagueIntercept.get(league) ?? Math.log(1.25)
    const ha = this.leagueHomeAdv.get(league) ?? 0.21
    return {
      homeAvg: Math.exp(base + ha),
      awayAvg: Math.exp(base),
      rho: this.leagueRho.get(league) ?? -0.055,
    }
  }

  predict(match: CanonicalMatch): CandidatePrediction {
    const base = this.leagueIntercept.get(match.league) ?? Math.log(1.25)
    const ha = this.leagueHomeAdv.get(match.league) ?? 0.21
    const aH = this.attack.get(match.homeId) ?? 0
    const dH = this.defence.get(match.homeId) ?? 0
    const aA = this.attack.get(match.awayId) ?? 0
    const dA = this.defence.get(match.awayId) ?? 0
    const rho = this.leagueRho.get(match.league) ?? -0.055

    const lambdaHome = clampNum(Math.exp(base + ha + aH + dA), 0.25, 4.8)
    const lambdaAway = clampNum(Math.exp(base + aA + dH), 0.20, 4.2)
    const m = deriveMarketsFromMatrix(lambdaHome, lambdaAway, rho, 15)
    return {
      probs: m.probs1x2,
      lambdaHome,
      lambdaAway,
      rho,
      over25: m.over25,
      bttsYes: m.bttsYes,
    }
  }

  update(match: CanonicalMatch): void {
    if (match.homeGoals === null || match.awayGoals === null) return
    const hg = match.homeGoals
    const ag = match.awayGoals

    const leagueSet = this.leagueTeams.get(match.league) ?? new Set<string>()
    leagueSet.add(match.homeId)
    leagueSet.add(match.awayId)
    this.leagueTeams.set(match.league, leagueSet)

    const base = this.leagueIntercept.get(match.league) ?? Math.log(1.25)
    const ha = this.leagueHomeAdv.get(match.league) ?? 0.21
    const aH = this.attack.get(match.homeId) ?? 0
    const dH = this.defence.get(match.homeId) ?? 0
    const aA = this.attack.get(match.awayId) ?? 0
    const dA = this.defence.get(match.awayId) ?? 0

    const muH = clampNum(Math.exp(base + ha + aH + dA), 0.25, 4.8)
    const muA = clampNum(Math.exp(base + aA + dH), 0.20, 4.2)
    const errH = hg - muH
    const errA = ag - muA

    // Gently decaying learning rate with L2 ridge regularization (prevents overfitting).
    const lr = this.seenMatches < 400 ? 0.055 : 0.036
    const reg = 0.025

    this.attack.set(match.homeId, clampNum(aH + lr * (errH - reg * aH), -1.1, 1.1))
    this.defence.set(match.awayId, clampNum(dA + lr * (errH - reg * dA), -1.1, 1.1))
    this.attack.set(match.awayId, clampNum(aA + lr * (errA - reg * aA), -1.1, 1.1))
    this.defence.set(match.homeId, clampNum(dH + lr * (errA - reg * dH), -1.1, 1.1))

    this.leagueIntercept.set(match.league, clampNum(base + 0.008 * (errH + errA), -0.3, 0.7))
    this.leagueHomeAdv.set(match.league, clampNum(ha + 0.006 * errH, 0.04, 0.45))

    // Online gradient step for Dixon-Coles low-score dependence rho on 0-0, 0-1, 1-0, 1-1.
    const rho = this.leagueRho.get(match.league) ?? -0.055
    let rhoGrad = 0
    if (hg === 0 && ag === 0) rhoGrad = (-muH * muA) / Math.max(0.2, 1 - muH * muA * rho)
    else if (hg === 0 && ag === 1) rhoGrad = muH / Math.max(0.2, 1 + muH * rho)
    else if (hg === 1 && ag === 0) rhoGrad = muA / Math.max(0.2, 1 + muA * rho)
    else if (hg === 1 && ag === 1) rhoGrad = -1 / Math.max(0.2, 1 - rho)
    this.leagueRho.set(match.league, clampNum(rho + 0.004 * (rhoGrad - 0.1 * rho), -0.14, 0.04))

    // Periodically re-center league attack/defence sums to zero (eliminates drift).
    this.seenMatches += 1
    if (this.seenMatches % 40 === 0) {
      this.recenterLeague(match.league)
    }
  }

  private recenterLeague(league: string): void {
    const teams = this.leagueTeams.get(league)
    if (!teams || teams.size < 4) return
    let sumA = 0
    let sumD = 0
    for (const t of teams) {
      sumA += this.attack.get(t) ?? 0
      sumD += this.defence.get(t) ?? 0
    }
    const meanA = sumA / teams.size
    const meanD = sumD / teams.size
    for (const t of teams) {
      this.attack.set(t, (this.attack.get(t) ?? 0) - meanA)
      this.defence.set(t, (this.defence.get(t) ?? 0) - meanD)
    }
    const base = this.leagueIntercept.get(league) ?? Math.log(1.25)
    this.leagueIntercept.set(league, clampNum(base + (meanA + meanD) * 0.5, -0.3, 0.7))
  }
}

/**
 * 6. Bayesian Conjugate Gamma–Poisson Model
 * Uses venue-specific attack/defence posteriors shrunk toward league priors,
 * providing principled posterior uncertainty (sigmaLogHome/Away).
 */
export class BayesianPoissonModel implements ForecastingModel {
  readonly id: ModelId = 'ppi-bayes-poisson'
  readonly label = 'Bayesian Gamma–Poisson'
  readonly family = 'PPI Bayesian'
  readonly version = 'PPI 3.0-Bayes'

  private priorStrength = 7.0
  private venueWeight = 0.65
  private rho = -0.05

  private homeStats = new Map<string, { n: number; gf: number; ga: number }>()
  private awayStats = new Map<string, { n: number; gf: number; ga: number }>()
  private leagueStats = new Map<string, { n: number; hg: number; ag: number }>()

  private leagueAvg(league: string) {
    const s = this.leagueStats.get(league)
    const k = 25
    const n = s?.n ?? 0
    return {
      homeAvg: ((s?.hg ?? 0) + k * 1.48) / (n + k),
      awayAvg: ((s?.ag ?? 0) + k * 1.22) / (n + k),
    }
  }

  private getOrInit(map: Map<string, { n: number; gf: number; ga: number }>, key: string) {
    return map.get(key) ?? { n: 0, gf: 0, ga: 0 }
  }

  predict(match: CanonicalMatch, features?: FeatureVector): CandidatePrediction {
    const { homeAvg, awayAvg } = this.leagueAvg(match.league)
    const hH = this.getOrInit(this.homeStats, match.homeId)
    const hA = this.getOrInit(this.awayStats, match.homeId)
    const aA = this.getOrInit(this.awayStats, match.awayId)
    const aH = this.getOrInit(this.homeStats, match.awayId)

    // Blend venue-specific and overall rates with conjugate Gamma prior shrinkage.
    const prior = this.priorStrength
    const hAttNum = hH.gf + (1 - this.venueWeight) * hA.gf + prior * homeAvg
    const hAttDen = hH.n + (1 - this.venueWeight) * hA.n + prior
    const hDefNum = hH.ga + (1 - this.venueWeight) * hA.ga + prior * awayAvg
    const hDefDen = hH.n + (1 - this.venueWeight) * hA.n + prior

    const aAttNum = aA.gf + (1 - this.venueWeight) * aH.gf + prior * awayAvg
    const aAttDen = aA.n + (1 - this.venueWeight) * aH.n + prior
    const aDefNum = aA.ga + (1 - this.venueWeight) * aH.ga + prior * homeAvg
    const aDefDen = aA.n + (1 - this.venueWeight) * aH.n + prior

    const homeAttackIdx = (hAttNum / hAttDen) / homeAvg
    const homeDefIdx = (hDefNum / hDefDen) / awayAvg
    const awayAttackIdx = (aAttNum / aAttDen) / awayAvg
    const awayDefIdx = (aDefNum / aDefDen) / homeAvg

    // Small, bounded opponent-adjusted form nudge when pre-match context exists.
    let formBoostH = 1
    let formBoostA = 1
    if (features?.adjFormHome != null) formBoostH = Math.exp(clampNum(features.adjFormHome * 0.14, -0.1, 0.1))
    if (features?.adjFormAway != null) formBoostA = Math.exp(clampNum(features.adjFormAway * 0.14, -0.1, 0.1))

    const lambdaHome = clampNum(homeAvg * homeAttackIdx * awayDefIdx * formBoostH, 0.25, 4.8)
    const lambdaAway = clampNum(awayAvg * awayAttackIdx * homeDefIdx * formBoostA, 0.20, 4.2)

    // Posterior std dev of log expected goals shrinks with effective sample size.
    const sigmaLogHome = Math.sqrt(1 / Math.max(4, hAttNum) + 1 / Math.max(4, aDefNum)) * 0.45
    const sigmaLogAway = Math.sqrt(1 / Math.max(4, aAttNum) + 1 / Math.max(4, hDefNum)) * 0.45

    const m = deriveMarketsFromMatrix(lambdaHome, lambdaAway, this.rho, 15)
    return {
      probs: m.probs1x2,
      lambdaHome,
      lambdaAway,
      rho: this.rho,
      over25: m.over25,
      bttsYes: m.bttsYes,
      sigmaLogHome,
      sigmaLogAway,
    }
  }

  update(match: CanonicalMatch): void {
    if (match.homeGoals === null || match.awayGoals === null) return
    const hH = this.getOrInit(this.homeStats, match.homeId)
    hH.n += 1; hH.gf += match.homeGoals; hH.ga += match.awayGoals
    this.homeStats.set(match.homeId, hH)

    const aA = this.getOrInit(this.awayStats, match.awayId)
    aA.n += 1; aA.gf += match.awayGoals; aA.ga += match.homeGoals
    this.awayStats.set(match.awayId, aA)

    const l = this.leagueStats.get(match.league) ?? { n: 0, hg: 0, ag: 0 }
    l.n += 1; l.hg += match.homeGoals; l.ag += match.awayGoals
    this.leagueStats.set(match.league, l)
  }
}

/**
 * 7. Lightweight L2-Regularised Multinomial Logistic Regression (1X2)
 * Trained online via SGD using strictly pre-match standardized features.
 */
export class RegularisedLogisticModel implements ForecastingModel {
  readonly id: ModelId = 'ppi-logistic'
  readonly label = 'Regularised multinomial logit'
  readonly family = 'PPI statistical ML'
  readonly version = 'PPI 3.0-Logit'

  // Weights for 3 classes (home=0, draw=1, away=2) x 7 features
  private readonly numFeatures = 7
  private w: number[][] = [
    [0.24, 0.85, 0.45, 0.08, 0.04, -0.03, 0.04],
    [-0.18, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00],
    [-0.06, -0.85, -0.45, -0.08, -0.04, 0.03, -0.04],
  ]

  private toVector(features?: FeatureVector): number[] {
    if (!features) return [1, 0, 0, 0, 0, 0, 0]
    const eloScaled = clampNum(features.eloDiff / 250, -2.5, 2.5)
    const strDiff = clampNum(
      Math.log(Math.max(0.25, features.attackHome * features.defenceAway)) -
        Math.log(Math.max(0.25, features.attackAway * features.defenceHome)),
      -2.2,
      2.2,
    )
    const formDiff = clampNum((features.adjFormHome ?? 0) - (features.adjFormAway ?? 0), -1.5, 1.5)
    const restDiff = clampNum(
      ((features.restDaysHome ?? 7) - (features.restDaysAway ?? 7)) / 7,
      -1.5,
      1.5,
    )
    const congDiff = clampNum(features.congestion14Home - features.congestion14Away, -3, 3) / 3
    const h2h = clampNum(features.h2hHomeGoalDiff, -1.5, 1.5)
    return [1, eloScaled, strDiff, formDiff, restDiff, congDiff, h2h]
  }

  private softmax(x: number[]): Probabilities1X2 {
    const logits = this.w.map((row) => row.reduce((sum, wj, j) => sum + wj * x[j], 0))
    const m = Math.max(...logits)
    const exps = logits.map((z) => Math.exp(z - m))
    const s = exps[0] + exps[1] + exps[2]
    return { home: exps[0] / s, draw: exps[1] / s, away: exps[2] / s }
  }

  predict(match: CanonicalMatch, features?: FeatureVector): CandidatePrediction {
    const x = this.toVector(features)
    const probs = normalize1X2(this.softmax(x))
    const lambdaHome = clampNum(
      (features?.leagueHomeAvg ?? 1.48) * Math.max(0.25, (features?.attackHome ?? 1) * (features?.defenceAway ?? 1)),
      0.25,
      4.5,
    )
    const lambdaAway = clampNum(
      (features?.leagueAwayAvg ?? 1.22) * Math.max(0.20, (features?.attackAway ?? 1) * (features?.defenceHome ?? 1)),
      0.20,
      4.0,
    )
    const m = deriveMarketsFromMatrix(lambdaHome, lambdaAway, -0.04, 14)
    return {
      probs,
      lambdaHome,
      lambdaAway,
      rho: -0.04,
      over25: m.over25,
      bttsYes: m.bttsYes,
    }
  }

  update(match: CanonicalMatch, features?: FeatureVector): void {
    const o = outcomeOf(match)
    if (!o || !features) return
    const x = this.toVector(features)
    const probs = this.softmax(x)
    const target = [o === 'home' ? 1 : 0, o === 'draw' ? 1 : 0, o === 'away' ? 1 : 0]
    const pred = [probs.home, probs.draw, probs.away]
    const lr = 0.012
    const l2 = 0.02

    for (let c = 0; c < 3; c += 1) {
      const gradScale = pred[c] - target[c]
      for (let j = 0; j < this.numFeatures; j += 1) {
        const reg = j === 0 ? 0 : l2 * this.w[c][j]
        this.w[c][j] = clampNum(this.w[c][j] - lr * (gradScale * x[j] + reg), -3, 3)
      }
    }
  }
}

export function combineProbabilities(
  items: Array<{ probs: Probabilities1X2; weight: number }>,
): Probabilities1X2 {
  let h = 0
  let d = 0
  let a = 0
  let wSum = 0
  for (const item of items) {
    if (!(item.weight > 0)) continue
    h += item.weight * safeProb(item.probs.home)
    d += item.weight * safeProb(item.probs.draw)
    a += item.weight * safeProb(item.probs.away)
    wSum += item.weight
  }
  if (wSum <= 0) return { home: 1 / 3, draw: 1 / 3, away: 1 / 3 }
  return normalize1X2({ home: h / wSum, draw: d / wSum, away: a / wSum })
}
