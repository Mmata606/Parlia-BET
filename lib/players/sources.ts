import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  emptyPlayerImage,
  isAllowedImageUrl,
  sanitizeAttribution,
  verifyCandidateIdentity,
} from './identity'
import type { CoachProfile, PlayerCareerEntry, VerifiedPlayerImage } from './types'

const CACHE_DIR = path.join('/tmp', 'parliabet-player-image-cache-v4')
const CACHE_TTL_MS = 1000 * 60 * 60 * 72 // 72 hours for stable player metadata/photos
const NEGATIVE_TTL_MS = 1000 * 60 * 60 * 6 // 6 hours for confirmed 200 OK misses only
const FETCH_TIMEOUT_MS = 6500

const HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'ParliaBet/3.0 (https://parliabet.app; football analytics reader)',
}

type DiskCacheEntry<T> = {
  value: T
  expiresAtMs: number
}

const memCache = new Map<string, DiskCacheEntry<unknown>>()

function cachePath(key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140)
  return path.join(CACHE_DIR, `${safe}.json`)
}

function readCache<T>(key: string): T | undefined {
  const now = Date.now()
  const mem = memCache.get(key) as DiskCacheEntry<T> | undefined
  if (mem && mem.expiresAtMs > now) return mem.value
  try {
    const file = cachePath(key)
    if (!existsSync(file)) return undefined
    const parsed = JSON.parse(readFileSync(file, 'utf-8')) as DiskCacheEntry<T>
    if (parsed && parsed.expiresAtMs > now) {
      memCache.set(key, parsed)
      return parsed.value
    }
  } catch {
    return undefined
  }
  return undefined
}

function writeCache<T>(key: string, value: T, ttlMs: number): void {
  const entry: DiskCacheEntry<T> = { value, expiresAtMs: Date.now() + ttlMs }
  memCache.set(key, entry)
  try {
    if (!existsSync(CACHE_DIR)) {
      mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 })
    }
    writeFileSync(cachePath(key), JSON.stringify(entry), {
      encoding: 'utf-8',
      mode: 0o600,
    })
  } catch {
    // ignore read-only fs
  }
}

// Serialize TheSportsDB and Wikidata requests separately to stay cleanly inside free rate limits
let tsdbQueue: Promise<unknown> = Promise.resolve()
let lastTsdbCallMs = 0
let wdQueue: Promise<unknown> = Promise.resolve()
let lastWdCallMs = 0

function queueTsdb<T>(fn: () => Promise<T>): Promise<T> {
  const run = tsdbQueue.then(async () => {
    const wait = Math.max(0, 380 - (Date.now() - lastTsdbCallMs))
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    lastTsdbCallMs = Date.now()
    return fn()
  })
  tsdbQueue = run.catch(() => undefined)
  return run
}

function queueWd<T>(fn: () => Promise<T>): Promise<T> {
  const run = wdQueue.then(async () => {
    const wait = Math.max(0, 220 - (Date.now() - lastWdCallMs))
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    lastWdCallMs = Date.now()
    return fn()
  })
  wdQueue = run.catch(() => undefined)
  return run
}

async function fetchJsonWithRetry(url: string): Promise<{ ok: boolean; status: number; data: unknown }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: HEADERS,
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        cache: 'no-store',
      })
      if (res.status === 429 && attempt === 0) {
        await new Promise((r) => setTimeout(r, 750))
        continue
      }
      if (!res.ok) return { ok: false, status: res.status, data: null }
      const data = await res.json()
      // MediaWiki/Wikidata can return HTTP 200 with an { error } object when rate-limited or maxlagged
      if (data && typeof data === 'object' && 'error' in data) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 750))
          continue
        }
        return { ok: false, status: 429, data: null }
      }
      return { ok: true, status: res.status, data }
    } catch {
      if (attempt === 1) return { ok: false, status: 0, data: null }
      await new Promise((r) => setTimeout(r, 350))
    }
  }
  return { ok: false, status: 0, data: null }
}

export type SportsDbEnrichment = {
  theSportsDbId: string
  image: VerifiedPlayerImage
  preferredFoot: string | null
  heightCm: number | null
  dateOfBirth: string | null
  birthPlace: string | null
  description: string | null
  nationality: string | null
  position: string | null
  jersey: string | null
}

function parseHeightCm(raw: string | null | undefined): number | null {
  if (!raw) return null
  const cmMatch = raw.match(/(\d{3})\s*cm/i)
  if (cmMatch) {
    const n = Number(cmMatch[1])
    if (n >= 145 && n <= 220) return n
  }
  const mMatch = raw.match(/([12][.,]\d{2})\s*m/i)
  if (mMatch) {
    const n = Math.round(Number(mMatch[1].replace(',', '.')) * 100)
    if (n >= 145 && n <= 220) return n
  }
  return null
}

export async function fetchTheSportsDbPlayer(
  name: string,
  clubName?: string,
): Promise<SportsDbEnrichment | null> {
  const key = `tsdb_p_${name}_${clubName ?? ''}`.toLowerCase()
  const cached = readCache<SportsDbEnrichment | null>(key)
  if (cached !== undefined) return cached

  const outcome = await queueTsdb(async (): Promise<{ confirmed: boolean; value: SportsDbEnrichment | null }> => {
    const url = `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${encodeURIComponent(name)}`
    const fetched = await fetchJsonWithRetry(url)
    if (!fetched.ok) return { confirmed: false, value: null }

    const json = fetched.data as {
      player?: Array<{
        idPlayer?: string
        strPlayer?: string
        strSport?: string
        strTeam?: string
        strNationality?: string
        strPosition?: string
        strNumber?: string
        strCutout?: string | null
        strThumb?: string | null
        strRender?: string | null
        strSide?: string | null
        strHeight?: string | null
        dateBorn?: string | null
        strBirthLocation?: string | null
        strDescriptionEN?: string | null
      }> | null
    }
    const candidates = json.player ?? []
    const match = candidates.find((c) =>
      verifyCandidateIdentity({
        targetName: name,
        targetClub: clubName,
        candidateName: c.strPlayer ?? '',
        candidateSport: c.strSport ?? 'Soccer',
        candidateTeam: c.strTeam ?? undefined,
        candidateDescription: c.strDescriptionEN ?? undefined,
      }),
    )
    if (!match?.idPlayer) return { confirmed: true, value: null }

    const cutoutUrl = isAllowedImageUrl(match.strCutout) || isAllowedImageUrl(match.strRender)
    const thumbUrl = isAllowedImageUrl(match.strThumb)
    const chosenUrl = cutoutUrl || thumbUrl
    const image: VerifiedPlayerImage = chosenUrl
      ? {
          url: chosenUrl,
          source: 'thesportsdb',
          kind: cutoutUrl ? 'cutout' : 'portrait',
          verified: true,
          attribution: 'TheSportsDB community artwork',
          license: 'TheSportsDB free public tier',
          fetchedAt: new Date().toISOString(),
        }
      : emptyPlayerImage()

    const footRaw = match.strSide?.trim()
    const preferredFoot =
      footRaw && ['left', 'right', 'both'].includes(footRaw.toLowerCase())
        ? footRaw.charAt(0).toUpperCase() + footRaw.slice(1).toLowerCase()
        : null

    return {
      confirmed: true,
      value: {
        theSportsDbId: match.idPlayer,
        image,
        preferredFoot,
        heightCm: parseHeightCm(match.strHeight),
        dateOfBirth: match.dateBorn?.trim() || null,
        birthPlace: match.strBirthLocation?.trim() || null,
        description: match.strDescriptionEN
          ? sanitizeAttribution(match.strDescriptionEN.slice(0, 320))
          : null,
        nationality: match.strNationality?.trim() || null,
        position: match.strPosition?.trim() || null,
        jersey: match.strNumber?.trim() || null,
      } satisfies SportsDbEnrichment,
    }
  })

  // Only cache confirmed 200 OK outcomes; never poison cache with transient 429/timeouts
  if (outcome.confirmed) {
    writeCache(key, outcome.value, outcome.value ? CACHE_TTL_MS : NEGATIVE_TTL_MS)
  }
  return outcome.value
}

export type WikidataEnrichment = {
  wikidataId: string
  image: VerifiedPlayerImage
  description: string | null
  careerHistory: PlayerCareerEntry[]
  heightCm: number | null
  dateOfBirth: string | null
}

async function resolveCommonsThumbUrl(filename: string): Promise<{
  url: string | null
  attribution: string
  license: string
}> {
  try {
    const cleanFile = filename.replace(/^File:/i, '').trim()
    if (!cleanFile) return { url: null, attribution: '', license: '' }
    const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      `File:${cleanFile}`,
    )}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480&format=json&origin=*`
    const res = await fetch(url, {
      headers: HEADERS,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: 'no-store',
    })
    if (!res.ok) return { url: null, attribution: '', license: '' }
    const json = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            imageinfo?: Array<{
              thumburl?: string
              url?: string
              extmetadata?: {
                Artist?: { value?: string }
                LicenseShortName?: { value?: string }
              }
            }>
          }
        >
      }
    }
    const pages = Object.values(json.query?.pages ?? {})
    const info = pages[0]?.imageinfo?.[0]
    const rawUrl = info?.thumburl || info?.url
    const safeUrl = isAllowedImageUrl(rawUrl)
    if (!safeUrl) return { url: null, attribution: '', license: '' }
    const artist = sanitizeAttribution(info?.extmetadata?.Artist?.value)
    const license = sanitizeAttribution(info?.extmetadata?.LicenseShortName?.value) || 'CC / Wikimedia'
    const attribution = artist ? `${artist} (${license})` : license
    return { url: safeUrl, attribution, license }
  } catch {
    return { url: null, attribution: '', license: '' }
  }
}

export async function fetchWikidataPerson(
  name: string,
  clubName?: string,
  expectedRole: 'player' | 'coach' = 'player',
): Promise<WikidataEnrichment | null> {
  const key = `wd_${expectedRole}_${name}_${clubName ?? ''}`.toLowerCase()
  const cached = readCache<WikidataEnrichment | null>(key)
  if (cached !== undefined) return cached

  const outcome = await queueWd(async (): Promise<{ confirmed: boolean; value: WikidataEnrichment | null }> => {
    const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
      name,
    )}&language=en&limit=6&format=json&origin=*`
    const searchFetched = await fetchJsonWithRetry(searchUrl)
    if (!searchFetched.ok) return { confirmed: false, value: null }

    const searchJson = searchFetched.data as {
      search?: Array<{ id?: string; label?: string; description?: string }>
    }
    if (!Array.isArray(searchJson.search)) {
      return { confirmed: false, value: null }
    }
    const candidate = searchJson.search.find((item) => {
      const desc = (item.description ?? '').toLowerCase()
      const footballMentioned =
        desc.includes('football') ||
        desc.includes('soccer') ||
        desc.includes('goalkeeper') ||
        desc.includes('midfielder') ||
        desc.includes('defender') ||
        desc.includes('forward') ||
        desc.includes('striker') ||
        desc.includes('winger') ||
        desc.includes('manager') ||
        desc.includes('coach')
      if (!footballMentioned) return false
      return verifyCandidateIdentity({
        targetName: name,
        targetClub: undefined,
        candidateName: item.label ?? '',
        candidateDescription: item.description ?? '',
      })
    })
    if (!candidate?.id) return { confirmed: true, value: null }

    const qid = candidate.id
    const entityUrl = `https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`
    const entityFetched = await fetchJsonWithRetry(entityUrl)
    if (!entityFetched.ok) return { confirmed: false, value: null }

    const entityJson = entityFetched.data as {
      entities?: Record<
        string,
        {
          claims?: Record<
            string,
            Array<{
              mainsnak?: {
                datavalue?: {
                  value?:
                    | string
                    | { time?: string; amount?: string; id?: string }
                }
              }
              qualifiers?: Record<
                string,
                Array<{ datavalue?: { value?: { time?: string } } }>
              >
            }>
          >
        }
      >
    }
    const claims = entityJson.entities?.[qid]?.claims ?? {}
    const imageClaim = claims.P18?.[0]?.mainsnak?.datavalue?.value
    const filename = typeof imageClaim === 'string' ? imageClaim : ''

    let image: VerifiedPlayerImage = emptyPlayerImage()
    if (filename) {
      const resolved = await resolveCommonsThumbUrl(filename)
      if (resolved.url) {
        image = {
          url: resolved.url,
          source: 'wikimedia',
          kind: 'portrait',
          verified: true,
          attribution: resolved.attribution || 'Wikimedia Commons',
          license: resolved.license || 'CC / Wikimedia',
          fetchedAt: new Date().toISOString(),
        }
      }
    }

    let heightCm: number | null = null
    const heightVal = claims.P2048?.[0]?.mainsnak?.datavalue?.value
    if (heightVal && typeof heightVal === 'object' && typeof heightVal.amount === 'string') {
      const num = parseFloat(heightVal.amount.replace('+', ''))
      if (Number.isFinite(num)) {
        if (num > 1 && num < 2.3) heightCm = Math.round(num * 100)
        else if (num >= 145 && num <= 220) heightCm = Math.round(num)
      }
    }

    let dateOfBirth: string | null = null
    const dobVal = claims.P569?.[0]?.mainsnak?.datavalue?.value
    if (dobVal && typeof dobVal === 'object' && typeof dobVal.time === 'string') {
      const match = dobVal.time.match(/\+?(\d{4}-\d{2}-\d{2})/)
      if (match) dateOfBirth = match[1]
    }

    // If Wikidata references a P18 file but Commons failed to resolve it, avoid caching the miss for 72h
    const confirmed = !filename || image.verified
    return {
      confirmed,
      value: {
        wikidataId: qid,
        image,
        description: candidate.description ?? null,
        careerHistory: [],
        heightCm,
        dateOfBirth,
      },
    }
  })

  if (outcome.confirmed) {
    writeCache(key, outcome.value, outcome.value ? CACHE_TTL_MS : NEGATIVE_TTL_MS)
  }
  return outcome.value
}

export async function resolveBestPlayerMedia(
  name: string,
  clubName?: string,
): Promise<{
  image: VerifiedPlayerImage
  theSportsDbId: string | null
  wikidataId: string | null
  preferredFoot: string | null
  heightCm: number | null
  dateOfBirth: string | null
  birthPlace: string | null
  description: string | null
}> {
  // Query TheSportsDB first (cutouts + foot + height); only fall back to Wikidata when TSDB lacks a verified photo
  const tsdb = await fetchTheSportsDbPlayer(name, clubName)
  const wd = tsdb?.image.verified
    ? null
    : await fetchWikidataPerson(name, clubName, 'player')

  const image =
    tsdb?.image.verified
      ? tsdb.image
      : wd?.image.verified
        ? wd.image
        : emptyPlayerImage()

  return {
    image,
    theSportsDbId: tsdb?.theSportsDbId ?? null,
    wikidataId: wd?.wikidataId ?? null,
    preferredFoot: tsdb?.preferredFoot ?? null,
    heightCm: tsdb?.heightCm ?? wd?.heightCm ?? null,
    dateOfBirth: tsdb?.dateOfBirth ?? wd?.dateOfBirth ?? null,
    birthPlace: tsdb?.birthPlace ?? null,
    description: tsdb?.description ?? wd?.description ?? null,
  }
}

export async function resolveCoachProfile(
  coachName: string,
  clubName: string,
  leagueSlug: string,
): Promise<CoachProfile> {
  const wd = await fetchWikidataPerson(coachName, clubName, 'coach')
  return {
    id: coachName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    name: coachName,
    clubName,
    leagueSlug,
    nationality: null,
    image: wd?.image.verified ? wd.image : emptyPlayerImage(),
    wikidataId: wd?.wikidataId ?? null,
  }
}
