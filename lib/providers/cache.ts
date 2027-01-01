import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const CACHE_DIR = path.join('/tmp', 'parliabet-provider-cache')

type CacheEntry<T> = {
  value: T
  cachedAt: string
  expiresAtMs: number
}

const memoryCache = new Map<string, CacheEntry<unknown>>()

function safeFilePath(key: string): string {
  const safeName = key.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140)
  return path.join(CACHE_DIR, `${safeName}.json`)
}

export function getCacheEntry<T>(key: string): {
  value: T
  cachedAt: string
  fresh: boolean
} | null {
  const now = Date.now()
  const mem = memoryCache.get(key) as CacheEntry<T> | undefined
  if (mem) {
    return {
      value: mem.value,
      cachedAt: mem.cachedAt,
      fresh: mem.expiresAtMs > now,
    }
  }

  const filePath = safeFilePath(key)
  try {
    if (!existsSync(filePath)) return null
    const parsed = JSON.parse(readFileSync(filePath, 'utf-8')) as Partial<CacheEntry<T>>
    if (parsed && typeof parsed.expiresAtMs === 'number' && 'value' in parsed) {
      const entry: CacheEntry<T> = {
        value: parsed.value as T,
        cachedAt: parsed.cachedAt ?? new Date(0).toISOString(),
        expiresAtMs: parsed.expiresAtMs,
      }
      memoryCache.set(key, entry as CacheEntry<unknown>)
      return {
        value: entry.value,
        cachedAt: entry.cachedAt,
        fresh: entry.expiresAtMs > now,
      }
    }
  } catch {
    return null
  }
  return null
}

export function setCacheEntry<T>(key: string, value: T, ttlMs: number): string {
  const cachedAt = new Date().toISOString()
  const entry: CacheEntry<T> = {
    value,
    cachedAt,
    expiresAtMs: Date.now() + ttlMs,
  }
  memoryCache.set(key, entry as CacheEntry<unknown>)
  try {
    if (!existsSync(CACHE_DIR)) {
      mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 })
    }
    writeFileSync(safeFilePath(key), JSON.stringify(entry), {
      encoding: 'utf-8',
      mode: 0o600,
    })
  } catch {
    // Ignore read-only filesystem errors
  }
  return cachedAt
}

export function resetCacheForTests(): void {
  memoryCache.clear()
}
