import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { verifyDevToken } from '@/lib/dev/auth'
import validationReport from '@/lib/data/validation-report.json'
import { getLastGoodCardStatus, getMatchweek } from '@/lib/feed'
import { getLedger } from '@/lib/ledger'
import { buildPrediction } from '@/lib/model'
import { MODEL_REGISTRY, SALT_PINNED_RELEASE } from '@/lib/ppi'
import { getProviderHealthReport } from '@/lib/providers'

export const dynamic = 'force-dynamic'

const SALT_STATUS_PATH = path.join('/tmp', 'parliabet-salt-status.json')

function readSaltStatus() {
  try {
    if (!existsSync(SALT_STATUS_PATH)) return null
    return JSON.parse(readFileSync(SALT_STATUS_PATH, 'utf-8')) as Record<string, unknown>
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  if (!verifyDevToken(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const t0 = performance.now()
  let dataFetchStatus: { status: 'PASS' | 'WARN' | 'FAIL'; detail: string; fixtureCount: number } = {
    status: 'FAIL',
    detail: 'Not checked',
    fixtureCount: 0,
  }
  let predictionStatus: { status: 'PASS' | 'FAIL'; detail: string } = {
    status: 'FAIL',
    detail: 'Not checked',
  }
  let ledgerStatus: { status: 'PASS' | 'FAIL'; detail: string; open: number; settled: number } = {
    status: 'FAIL',
    detail: 'Not checked',
    open: 0,
    settled: 0,
  }

  try {
    const matchweek = await getMatchweek()
    dataFetchStatus = {
      status: matchweek.fixtures.length > 0 ? (matchweek.dataMode === 'live' ? 'PASS' : 'WARN') : 'FAIL',
      detail: `mode=${matchweek.dataMode}, fixtures=${matchweek.fixtures.length}, updated=${matchweek.generatedAt}`,
      fixtureCount: matchweek.fixtures.length,
    }

    const sample = matchweek.fixtures[0]
    if (sample) {
      const pred = buildPrediction(sample)
      const probSum = pred.homeWin + pred.draw + pred.awayWin
      const ok =
        Number.isFinite(probSum) &&
        Math.abs(probSum - 1) < 0.02 &&
        pred.banker.probability > 0 &&
        pred.plusOne.probability > 0
      predictionStatus = {
        status: ok ? 'PASS' : 'FAIL',
        detail: `version=${pred.version}, 1X2_sum=${probSum.toFixed(4)}, banker=${(pred.banker.probability * 100).toFixed(1)}%, plus1=${(pred.plusOne.probability * 100).toFixed(1)}%`,
      }
    } else {
      predictionStatus = { status: 'FAIL', detail: 'No fixture available for sanity test' }
    }
  } catch (error) {
    dataFetchStatus = {
      status: 'FAIL',
      detail: error instanceof Error ? error.message.slice(0, 180) : 'Feed error',
      fixtureCount: 0,
    }
  }

  try {
    const ledger = await getLedger()
    ledgerStatus = {
      status: 'PASS',
      detail: `open=${ledger.open.length}, settled=${ledger.settled.length}, history=${ledger.historyMode}, hitRate=${(ledger.summary.all.hitRate * 100).toFixed(1)}%`,
      open: ledger.open.length,
      settled: ledger.settled.length,
    }
  } catch (error) {
    ledgerStatus = {
      status: 'FAIL',
      detail: error instanceof Error ? error.message.slice(0, 180) : 'Ledger error',
      open: 0,
      settled: 0,
    }
  }

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      checkDurationMs: Number((performance.now() - t0).toFixed(1)),
      cacheStatus: getLastGoodCardStatus(),
      healthChecks: {
        dataFetch: dataFetchStatus,
        predictionGeneration: predictionStatus,
        ledgerSettlement: ledgerStatus,
      },
      saltRuntime: readSaltStatus(),
      providerHealth: getProviderHealthReport(),
      validationReport,
      modelRegistry: MODEL_REGISTRY,
      saltPinnedRelease: SALT_PINNED_RELEASE,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
