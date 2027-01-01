import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

// Module 5: Data Provider Integration
// Strictly allowlisted ESPN public soccer endpoints with timeouts, deduplication,
// memory + disk caching, and safe error handling. No secrets or arbitrary URLs.

const ESPN_SITE_ROOT = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
const ESPN_STANDINGS_ROOT = 'https://site.api.espn.com/apis/v2/sports/soccer'
const FETCH_TIMEOUT_MS = 6500
const CACHE_DIR = path.join('/tmp', 'parliabet-world-cache')
const SAFE_SLUG_RE = /^[a-z0-9._-]+$/
const SAFE_EVENT_ID_RE = /^\d+$/
const SAFE_DATE_KEY_RE = /^\d{8}$/

type CacheRecord<T> = {
  value: T
  cachedAt: string
  expiresAt: number
}

const memoryCache = new Map<string, CacheRecord<unknown>>()
const inFlightRequests = new Map<string, Promise<ProviderFetchResult<unknown>>>()

export type ProviderFetchResult<T> = {
  ok: boolean
  data: T | null
  freshness: 'live' | 'cached' | 'unavailable'
  updatedAt: string
  error: string | null
}

function ensureCacheDir(): void {
  try {
    if (!existsSync(CACHE_DIR)) {
      mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 })
    }
  } catch {
    // Ignore read-only filesystem errors
  }
}

function cacheFilePath(key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9._-]/g, '_')
  return path.join(CACHE_DIR, `${safe}.json`)
}

function readCache<T>(key: string): { value: T; cachedAt: string; fresh: boolean } | null {
  const now = Date.now()
  const mem = memoryCache.get(key) as CacheRecord<T> | undefined
  if (mem) {
    return { value: mem.value, cachedAt: mem.cachedAt, fresh: mem.expiresAt > now }
  }

  try {
    const file = cacheFilePath(key)
    if (!existsSync(file)) return null
    const parsed = JSON.parse(readFileSync(file, 'utf-8')) as CacheRecord<T>
    if (!parsed || typeof parsed.expiresAt !== 'number' || !parsed.cachedAt) return null
    memoryCache.set(key, parsed)
    return { value: parsed.value, cachedAt: parsed.cachedAt, fresh: parsed.expiresAt > now }
  } catch {
    return null
  }
}

function writeCache<T>(key: string, value: T, ttlMs: number): string {
  const cachedAt = new Date().toISOString()
  const record: CacheRecord<T> = {
    value,
    cachedAt,
    expiresAt: Date.now() + ttlMs,
  }
  memoryCache.set(key, record)
  try {
    ensureCacheDir()
    writeFileSync(cacheFilePath(key), JSON.stringify(record), {
      encoding: 'utf-8',
      mode: 0o600,
    })
  } catch {
    // Ignore disk write issues on read-only environments
  }
  return cachedAt
}

async function cachedEspnGet<T>(
  cacheKey: string,
  url: string,
  ttlMs: number,
): Promise<ProviderFetchResult<T>> {
  const cached = readCache<T>(cacheKey)
  if (cached?.fresh) {
    return {
      ok: true,
      data: cached.value,
      freshness: 'cached',
      updatedAt: cached.cachedAt,
      error: null,
    }
  }

  const pending = inFlightRequests.get(cacheKey) as Promise<ProviderFetchResult<T>> | undefined
  if (pending) return pending

  const req = (async (): Promise<ProviderFetchResult<T>> => {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; Parliabet/2.0; football analysis)',
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        cache: 'no-store',
      })
      if (!res.ok) {
        if (cached) {
          return {
            ok: true,
            data: cached.value,
            freshness: 'cached',
            updatedAt: cached.cachedAt,
            error: `Upstream HTTP ${res.status}; serving cached copy.`,
          }
        }
        return {
          ok: false,
          data: null,
          freshness: 'unavailable',
          updatedAt: new Date().toISOString(),
          error: `Data source returned HTTP ${res.status}.`,
        }
      }

      const json = (await res.json()) as T
      const updatedAt = writeCache(cacheKey, json, ttlMs)
      return {
        ok: true,
        data: json,
        freshness: 'live',
        updatedAt,
        error: null,
      }
    } catch (err) {
      if (cached) {
        return {
          ok: true,
          data: cached.value,
          freshness: 'cached',
          updatedAt: cached.cachedAt,
          error: 'Upstream request timed out; serving cached copy.',
        }
      }
      return {
        ok: false,
        data: null,
        freshness: 'unavailable',
        updatedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message.slice(0, 120) : 'Network request failed.',
      }
    }
  })().finally(() => {
    inFlightRequests.delete(cacheKey)
  })

  inFlightRequests.set(cacheKey, req as Promise<ProviderFetchResult<unknown>>)
  return req
}

export async function fetchEspnScoreboardRaw<T>(
  competitionSlug: string,
  compactDate?: string,
  ttlMs = 1000 * 60 * 5,
): Promise<ProviderFetchResult<T>> {
  if (!SAFE_SLUG_RE.test(competitionSlug)) {
    return {
      ok: false,
      data: null,
      freshness: 'unavailable',
      updatedAt: new Date().toISOString(),
      error: 'Invalid competition identifier.',
    }
  }
  const datePart =
    compactDate && SAFE_DATE_KEY_RE.test(compactDate) ? `?dates=${compactDate}` : ''
  const key = `sb_${competitionSlug}_${compactDate && SAFE_DATE_KEY_RE.test(compactDate) ? compactDate : 'current'}`
  return cachedEspnGet<T>(key, `${ESPN_SITE_ROOT}/${competitionSlug}/scoreboard${datePart}`, ttlMs)
}

export async function fetchEspnStandingsRaw<T>(
  competitionSlug: string,
  ttlMs = 1000 * 60 * 20,
): Promise<ProviderFetchResult<T>> {
  if (!SAFE_SLUG_RE.test(competitionSlug)) {
    return {
      ok: false,
      data: null,
      freshness: 'unavailable',
      updatedAt: new Date().toISOString(),
      error: 'Invalid competition identifier.',
    }
  }
  return cachedEspnGet<T>(
    `st_${competitionSlug}_current`,
    `${ESPN_STANDINGS_ROOT}/${competitionSlug}/standings`,
    ttlMs,
  )
}

export async function fetchEspnSummaryRaw<T>(
  competitionSlug: string,
  eventId: string,
  ttlMs = 1000 * 60 * 5,
): Promise<ProviderFetchResult<T>> {
  if (!SAFE_SLUG_RE.test(competitionSlug) || !SAFE_EVENT_ID_RE.test(eventId)) {
    return {
      ok: false,
      data: null,
      freshness: 'unavailable',
      updatedAt: new Date().toISOString(),
      error: 'Invalid fixture identifier.',
    }
  }
  return cachedEspnGet<T>(
    `sum_${competitionSlug}_${eventId}`,
    `${ESPN_SITE_ROOT}/${competitionSlug}/summary?event=${eventId}`,
    ttlMs,
  )
}
