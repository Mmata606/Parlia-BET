import crypto from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const AUTH_STORE_PATH = path.join('/tmp', 'parliabet-dev-auth.json')
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8 // 8 hours

// In-memory random signing key fallback when no env secret is provided.
const fallbackSecret = crypto.randomBytes(32).toString('hex')

type StoredCredential = {
  salt: string
  hash: string
  claimedAt: string
}

function getSigningKey(): string {
  return process.env.DEV_SESSION_SECRET || fallbackSecret
}

function readEnvPin(): string | null {
  const val = process.env.DEV_CONSOLE_PIN?.trim()
  return val && val.length > 0 ? val : null
}

function readStoredCredential(): StoredCredential | null {
  try {
    if (!existsSync(AUTH_STORE_PATH)) return null
    const raw = readFileSync(AUTH_STORE_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as StoredCredential
    if (parsed?.salt && parsed?.hash) return parsed
    return null
  } catch {
    return null
  }
}

function hashSecret(secret: string, salt: string): Buffer {
  return crypto.scryptSync(secret, salt, 64)
}

function safeEqualHex(aHex: string, bBuf: Buffer): boolean {
  const aBuf = Buffer.from(aHex, 'hex')
  if (aBuf.length !== bBuf.length) return false
  return crypto.timingSafeEqual(aBuf, bBuf)
}

export function getAuthSetupState(): {
  configured: boolean
  setupRequired: boolean
  mode: 'env' | 'claimed' | 'unconfigured'
} {
  if (readEnvPin()) {
    return { configured: true, setupRequired: false, mode: 'env' }
  }
  if (readStoredCredential()) {
    return { configured: true, setupRequired: false, mode: 'claimed' }
  }
  return { configured: false, setupRequired: true, mode: 'unconfigured' }
}

export function claimInitialPin(pin: string): { ok: boolean; error?: string } {
  if (readEnvPin()) {
    return { ok: false, error: 'Developer console PIN is already configured by environment.' }
  }
  if (readStoredCredential()) {
    return { ok: false, error: 'Developer console PIN has already been claimed.' }
  }
  const trimmed = pin.trim()
  if (trimmed.length < 4 || trimmed.length > 128) {
    return { ok: false, error: 'PIN/password must be between 4 and 128 characters.' }
  }

  const salt = crypto.randomBytes(16).toString('hex')
  const hash = hashSecret(trimmed, salt).toString('hex')
  const payload: StoredCredential = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  }

  try {
    writeFileSync(AUTH_STORE_PATH, JSON.stringify(payload), {
      encoding: 'utf-8',
      mode: 0o600,
    })
  } catch {
    return { ok: false, error: 'Unable to persist credential on server.' }
  }

  return { ok: true }
}

export function verifyPin(pin: string): boolean {
  const trimmed = pin.trim()
  if (!trimmed) return false

  const envPin = readEnvPin()
  if (envPin) {
    const a = crypto.createHash('sha256').update(trimmed).digest()
    const b = crypto.createHash('sha256').update(envPin).digest()
    return crypto.timingSafeEqual(a, b)
  }

  const stored = readStoredCredential()
  if (!stored) return false
  const derived = hashSecret(trimmed, stored.salt)
  return safeEqualHex(stored.hash, derived)
}

export function issueDevToken(): { token: string; expiresAt: string } {
  const exp = Date.now() + TOKEN_TTL_MS
  const nonce = crypto.randomBytes(16).toString('hex')
  const payloadB64 = Buffer.from(
    JSON.stringify({ sub: 'dev-console', exp, nonce }),
  ).toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payloadB64)
    .digest('base64url')
  return {
    token: `${payloadB64}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  }
}

export function verifyDevToken(authHeader: string | null): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false
  const token = authHeader.slice('Bearer '.length).trim()
  const parts = token.split('.')
  if (parts.length !== 2) return false
  const [payloadB64, sigB64] = parts
  if (!payloadB64 || !sigB64) return false

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payloadB64)
    .digest()
  let providedSig: Buffer
  try {
    providedSig = Buffer.from(sigB64, 'base64url')
  } catch {
    return false
  }
  if (providedSig.length !== expectedSig.length) return false
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return false

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8'),
    ) as { sub?: string; exp?: number }
    if (parsed.sub !== 'dev-console') return false
    if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return false
    return true
  } catch {
    return false
  }
}
