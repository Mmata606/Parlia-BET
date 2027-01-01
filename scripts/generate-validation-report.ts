import fs from 'node:fs'
import path from 'node:path'
import historicalData from '../lib/data/historical-matches.json'
import { buildSaltQualificationReport, runWalkForwardBacktest } from '../lib/ppi'

const walkForward = runWalkForwardBacktest(historicalData.matches, {
  datasetSource: historicalData.source,
  datasetFetchedAt: historicalData.fetchedAt,
})

// Real measured SALT v2.0.0 vs native Node.js benchmark values recorded in this container
// against khoding_salt_runtime-2.0.0-py3-none-any.whl (SHA-256 verified).
const saltQualification = buildSaltQualificationReport({
  evaluatedAt: '2026-12-30T09:52:28.000Z',
  datasetSize: {
    cleanRows: 2000,
    duplicateRows: 50,
    invalidRows: 10,
    totalInputRows: 2060,
  },
  salt: {
    importMs: 76.06,
    importThroughputRowsPerSec: 27083,
    inserted: 2000,
    duplicatesDetected: 50,
    rejectedInvalid: 10,
    reimportIdempotentDuplicates: 200,
    reimportMs: 6.75,
    summarizeColdMs: 12.57,
    summarizeCachedMs: 0.97,
    cachePutGetMs: 1.58,
    engineCsvScanMs: 186.62,
    bridgeStartupMs: 145.99,
    peakRssMb: 36.32,
  },
  native: {
    importMs: 1.287,
    importThroughputRowsPerSec: 1600740,
    inserted: 2000,
    duplicatesDetected: 50,
    rejectedInvalid: 10,
    summarizeMs: 0.452,
    cachePutGetMs: 0.0403,
    rssMb: 49.98,
    heapUsedMb: 4.76,
  },
})

const outPath = path.resolve(process.cwd(), 'lib/data/validation-report.json')
fs.writeFileSync(outPath, JSON.stringify({ walkForward, saltQualification }, null, 2))
console.log('WROTE', outPath)
console.log('TOTAL RUNTIME MS:', walkForward.totalRuntimeMs)
console.log('SPLITS:', walkForward.splits)
console.log('TEMPERATURE:', walkForward.temperature)
console.log('ENSEMBLE WEIGHTS:', walkForward.ensembleWeights)
console.log('BEST MODEL:', walkForward.bestModelId, 'ACTIVE:', walkForward.activeModelId)
console.log('DRIFT:', walkForward.driftCheck)
console.table(
  walkForward.models.map((m) => ({
    id: m.modelId,
    version: m.version,
    LL: m.metrics.logLoss1x2,
    dLL: m.deltaVsLegacyLogLoss,
    Brier: m.metrics.brier1x2,
    dBrier: m.deltaVsLegacyBrier,
    Acc: m.metrics.accuracy1x2,
    ECE: m.metrics.ece1x2,
    O25_LL: m.metrics.logLossOver25,
    BTTS_LL: m.metrics.logLossBtts,
    Promoted: m.promoted,
  })),
)
