import { NextResponse } from 'next/server'
import {
  claimInitialPin,
  getAuthSetupState,
  issueDevToken,
  verifyPin,
} from '@/lib/dev/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(getAuthSetupState(), {
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function POST(request: Request) {
  let body: { action?: unknown; pin?: unknown }
  try {
    body = (await request.json()) as { action?: unknown; pin?: unknown }
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const action = typeof body.action === 'string' ? body.action : 'login'
  const pin = typeof body.pin === 'string' ? body.pin : ''

  if (action === 'claim') {
    const claimed = claimInitialPin(pin)
    if (!claimed.ok) {
      return NextResponse.json({ error: claimed.error }, { status: 400 })
    }
    return NextResponse.json(
      { ok: true, ...issueDevToken() },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (action !== 'login') {
    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 })
  }

  const state = getAuthSetupState()
  if (state.setupRequired) {
    return NextResponse.json(
      { error: 'First-run PIN setup required.' },
      { status: 409 },
    )
  }

  if (!verifyPin(pin)) {
    return NextResponse.json({ error: 'Incorrect PIN or password.' }, { status: 401 })
  }

  return NextResponse.json(
    { ok: true, ...issueDevToken() },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
