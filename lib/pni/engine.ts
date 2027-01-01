import crypto from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { formatRelativeTime } from '../format'
import { classifyArticle, computeRelevanceScore, extractPredictionEvents } from './classify'
import { articleMatchesTeam, extractEntities } from './entities'
import { ALLOWED_NEWS_HOSTS, DEFAULT_NEWS_SOURCES, SOURCE_BY_ID } from './sources'
import {
  NEWS_CATEGORY_LABELS,
  PNI_CATEGORIES,
  type NewsCategory,
  type NewsSourceConfig,
  type PniAdminConfig,
  type PniAdminOverride,
  type PniArticle,
  type PniFilterOptions,
  type PniSnapshot,
  type PniStats,
  type PredictionNewsEvent,
  type RawParsedArticle,
  type SourceHealthRecord,
  type SourceRegion,
  type VerificationStatus,
} from './types'
import { parseEspnNewsJson, parseFeedXml } from './xml'

export const PNI_REFRESH_INTERVAL_MS = 300_000 // 5 minutes default
const REQUEST_TIMEOUT_MS = 6_500
const MAX_STORED_ARTICLES = 220
const MAX_ARCHIVE_LINES = 1_200
const CONCURRENCY_LIMIT = 6

const CACHE_PATH = path.join('/tmp', 'parliabet-pni-cache.json')
const ADMIN_PATH = path.join('/tmp', 'parliabet-pni-admin.json')
const ARCHIVE_PATH = path.join('/tmp', 'parliabet-pni-archive.jsonl')

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'after', 'over',
  'amid', 'ahead', 'about', 'have', 'has', 'will', 'are', 'was', 'were', 'his',
  'her', 'their', 'its', 'but', 'not', 'out', 'off', 'new', 'now', 'who',
  'what', 'when', 'why', 'how', 'can', 'could', 'may', 'might', 'more', 'most',
  'than', 'then', 'them', 'they', 'you', 'your', 'our', 'all', 'any', 'been',
  'being', 'both', 'did', 'does', 'done', 'just', 'like', 'make', 'many',
  'much', 'one', 'two', 'via', 'vs', 'report', 'reports', 'news', 'latest',
  'today', 'live', 'update', 'updates', 'says', 'said', 'claim', 'claims',
  'football', 'soccer', 'club', 'clubs', 'player', 'players', 'team', 'teams',
  'transfer', 'transfers', 'deal', 'deals', 'window', 'january', 'summer',
  'sign', 'signs', 'signing', 'move', 'moves', 'set', 'get', 'gets', 'watch',
])

const lastHostFetchMs = new Map<string, number>()
let memorySnapshot: PniSnapshot | null = null
let inFlightRefresh: Promise<PniSnapshot> | null = null
let adminConfigCache: PniAdminConfig | null = null

const sourceHealthMap = new Map<string, SourceHealthRecord>()
for (const source of DEFAULT_NEWS_SOURCES) {
  sourceHealthMap.set(source.id, {
    sourceId: source.id,
    name: source.name,
    publisher: source.publisher,
    region: source.region,
    tier: source.tier,
    kind: source.kind,
    viaGoogleNews: source.viaGoogleNews,
    enabled: source.enabledByDefault,
    status: 'idle',
    lastAttemptAt: null,
    lastSuccessAt: null,
    lastErrorAt: null,
    lastErrorReason: null,
    latencyMs: null,
    itemsCollected: 0,
    itemsAccepted: 0,
    consecutiveFailures: 0,
    policyNote: source.policyNote,
  })
}

function stableId(seed: string): string {
  return crypto.createHash('sha256').update(seed).digest('hex').slice(0, 16)
}

function emptyCategoryCounts(): Record<NewsCategory, number> {
  const out = {} as Record<NewsCategory, number>
  for (const cat of PNI_CATEGORIES) out[cat] = 0
  return out
}

function emptyRegionCounts(): Record<SourceRegion, number> {
  return { international: 0, 'south-africa': 0, africa: 0 }
}

function emptyVerificationCounts(): Record<VerificationStatus, number> {
  return { confirmed: 0, reported: 0, rumour: 0, unverified: 0 }
}

export function getAdminConfig(): PniAdminConfig {
  if (adminConfigCache) return adminConfigCache
  try {
    if (existsSync(ADMIN_PATH)) {
      const parsed = JSON.parse(readFileSync(ADMIN_PATH, 'utf-8')) as PniAdminConfig
      if (parsed && Array.isArray(parsed.disabledSourceIds) && parsed.overrides) {
        adminConfigCache = parsed
        return parsed
      }
    }
  } catch {
    // Fall back to defaults
  }
  const initial: PniAdminConfig = {
    disabledSourceIds: [],
    overrides: {},
    updatedAt: new Date().toISOString(),
  }
  adminConfigCache = initial
  return initial
}

function saveAdminConfig(config: PniAdminConfig): void {
  adminConfigCache = config
  try {
    writeFileSync(ADMIN_PATH, JSON.stringify(config), { encoding: 'utf-8', mode: 0o600 })
  } catch {
    // Ignore ephemeral/read-only filesystem write errors
  }
}

export function setSourceEnabled(sourceId: string, enabled: boolean): boolean {
  if (!SOURCE_BY_ID.has(sourceId)) return false
  const config = getAdminConfig()
  const disabled = new Set(config.disabledSourceIds)
  if (enabled) disabled.delete(sourceId)
  else disabled.add(sourceId)
  saveAdminConfig({
    ...config,
    disabledSourceIds: [...disabled],
    updatedAt: new Date().toISOString(),
  })
  const health = sourceHealthMap.get(sourceId)
  if (health) {
    health.enabled = enabled
    if (!enabled) health.status = 'disabled'
    else if (health.status === 'disabled') health.status = 'idle'
  }
  return true
}

export function setArticleOverride(override: {
  articleId: string
  category?: NewsCategory
  verificationStatus?: VerificationStatus
  note?: string
}): PniAdminOverride {
  const config = getAdminConfig()
  const record: PniAdminOverride = {
    articleId: override.articleId,
    category: override.category,
    verificationStatus: override.verificationStatus,
    note: override.note?.slice(0, 200),
    updatedAt: new Date().toISOString(),
  }
  saveAdminConfig({
    ...config,
    overrides: {
      ...config.overrides,
      [override.articleId]: record,
    },
    updatedAt: record.updatedAt,
  })
  // Apply immediately to live memory snapshot if present
  if (memorySnapshot) {
    const articles = memorySnapshot.articles.map((art) => {
      if (art.id !== record.articleId) return art
      const nextCat = record.category ?? art.category
      const nextVer = record.verificationStatus ?? art.verificationStatus
      return {
        ...art,
        category: nextCat,
        categoryLabel: NEWS_CATEGORY_LABELS[nextCat],
        verificationStatus: nextVer,
        adminOverridden: true,
      }
    })
    memorySnapshot = {
      ...memorySnapshot,
      articles,
      predictionEvents: extractPredictionEvents(articles, memorySnapshot.generatedAt),
    }
  }
  return record
}

function titleTokens(normalizedTitle: string): Set<string> {
  return new Set(
    normalizedTitle
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t)),
  )
}

function sharedTokenCount(a: Set<string>, b: Set<string>): number {
  let shared = 0
  const [small, large] = a.size <= b.size ? [a, b] : [b, a]
  for (const token of small) {
    if (large.has(token)) shared += 1
  }
  return shared
}

/**
 * Pure deduplication, syndication-awareness, clustering, entity tagging,
 * classification and relevance-scoring pipeline. Exported for unit tests.
 */
export function clusterAndScoreArticles(
  rawArticles: RawParsedArticle[],
  options: {
    nowMs: number
    overrides?: Record<string, PniAdminOverride>
    maxArticles?: number
  },
): {
  articles: PniArticle[]
  exactDuplicatesRemoved: number
  nearDuplicatesClustered: number
  syndicatedCopiesFlagged: number
} {
  // 1. Exact duplicate removal (same canonical URL OR exact normalized title + publisher)
  const seenUrls = new Set<string>()
  const seenTitlePublisher = new Set<string>()
  const unique: RawParsedArticle[] = []
  let exactDuplicatesRemoved = 0

  // Sort oldest-unknown last; prefer direct feeds over Google News aggregators, then official/tier1
  const tierRank = { official: 0, tier1: 1, tier2: 2, aggregator: 3 }
  const ordered = [...rawArticles].sort((a, b) => {
    const aDirect = a.viaGoogleNews ? 1 : 0
    const bDirect = b.viaGoogleNews ? 1 : 0
    if (aDirect !== bDirect) return aDirect - bDirect
    const tDiff = tierRank[a.publisherTier] - tierRank[b.publisherTier]
    if (tDiff !== 0) return tDiff
    const aMs = a.publishedAt ? Date.parse(a.publishedAt) : 0
    const bMs = b.publishedAt ? Date.parse(b.publishedAt) : 0
    return bMs - aMs
  })

  for (const item of ordered) {
    const tpKey = `${item.normalizedTitle}::${item.publisher.toLowerCase()}`
    if (seenUrls.has(item.canonicalUrl) || seenTitlePublisher.has(tpKey)) {
      exactDuplicatesRemoved += 1
      continue
    }
    seenUrls.add(item.canonicalUrl)
    seenTitlePublisher.add(tpKey)
    unique.push(item)
  }

  // 2. Near-duplicate story clustering
  type Cluster = {
    id: string
    tokens: Set<string>
    members: Array<{
      raw: RawParsedArticle
      classification: ReturnType<typeof classifyArticle>
      isSyndicatedCopy: boolean
      syndicatedFromPublisher: string | null
    }>
  }

  const clusters: Cluster[] = []
  let nearDuplicatesClustered = 0
  let syndicatedCopiesFlagged = 0

  for (const raw of unique) {
    const tokens = titleTokens(raw.normalizedTitle)
    const classification = classifyArticle(raw)

    let matchedCluster: Cluster | null = null
    let exactHeadlineInCluster = false
    let earliestPublisher: string | null = null

    for (const cluster of clusters) {
      const exactMember = cluster.members.find(
        (m) => m.raw.normalizedTitle === raw.normalizedTitle,
      )
      if (exactMember) {
        matchedCluster = cluster
        exactHeadlineInCluster = true
        earliestPublisher = exactMember.raw.publisher
        break
      }
      const lead = cluster.members[0]
      const smaller = Math.min(tokens.size, cluster.tokens.size)
      if (smaller < 2) continue
      const shared = sharedTokenCount(tokens, cluster.tokens)
      const sameStory =
        smaller <= 3
          ? shared >= 2 && shared / smaller >= 0.67
          : shared >= 3 && shared / smaller >= 0.56
      if (sameStory) {
        matchedCluster = cluster
        earliestPublisher = lead.raw.publisher
        break
      }
    }

    if (matchedCluster) {
      nearDuplicatesClustered += 1
      const isSyndicatedCopy =
        exactHeadlineInCluster ||
        classification.originality === 'syndicated' ||
        raw.publisher.toLowerCase() === earliestPublisher?.toLowerCase()
      if (isSyndicatedCopy) {
        syndicatedCopiesFlagged += 1
      }
      matchedCluster.members.push({
        raw,
        classification: isSyndicatedCopy
          ? { ...classification, originality: 'syndicated' }
          : classification,
        isSyndicatedCopy,
        syndicatedFromPublisher: isSyndicatedCopy ? earliestPublisher : null,
      })
    } else {
      clusters.push({
        id: `clu-${stableId(raw.normalizedTitle)}`,
        tokens,
        members: [
          {
            raw,
            classification,
            isSyndicatedCopy: classification.originality === 'syndicated',
            syndicatedFromPublisher: null,
          },
        ],
      })
    }
  }

  // 3. Build scored lead article per cluster
  const articles: PniArticle[] = clusters.map((cluster) => {
    // Lead selection prefers non-syndicated, official/tier1, direct feed, freshest valid timestamp
    const rankedMembers = [...cluster.members].sort((a, b) => {
      if (a.isSyndicatedCopy !== b.isSyndicatedCopy) return a.isSyndicatedCopy ? 1 : -1
      const td = tierRank[a.raw.publisherTier] - tierRank[b.raw.publisherTier]
      if (td !== 0) return td
      if (a.raw.viaGoogleNews !== b.raw.viaGoogleNews) return a.raw.viaGoogleNews ? 1 : -1
      const aMs = a.raw.publishedAt ? Date.parse(a.raw.publishedAt) : 0
      const bMs = b.raw.publishedAt ? Date.parse(b.raw.publishedAt) : 0
      return bMs - aMs
    })

    const lead = rankedMembers[0]
    const allPublishers = new Set(cluster.members.map((m) => m.raw.publisher.toLowerCase()))
    // Independent confirmation strictly excludes syndicated copies!
    const independentPublishers = new Set(
      cluster.members
        .filter((m) => !m.isSyndicatedCopy)
        .map((m) => m.raw.publisher.toLowerCase()),
    )
    const independentSourceCount = Math.max(1, independentPublishers.size)
    const coverage = allPublishers.size

    const entities = extractEntities(lead.raw.title, lead.raw.excerpt)
    const sourceCfg = SOURCE_BY_ID.get(lead.raw.sourceId)
    const id = `pni-${stableId(`${lead.raw.canonicalUrl}|${lead.raw.normalizedTitle}`)}`

    const override = options.overrides?.[id]
    const category = override?.category ?? lead.classification.category
    // Never auto-upgrade a rumour to confirmed just from syndicated repeats
    let verificationStatus = override?.verificationStatus ?? lead.classification.verificationStatus
    if (
      !override &&
      verificationStatus === 'reported' &&
      independentSourceCount >= 2 &&
      category !== 'transfer-rumours' &&
      category !== 'match-previews' &&
      (category === 'injuries' ||
        category === 'suspensions' ||
        category === 'lineups' ||
        category === 'managerial-changes' ||
        category === 'confirmed-signings')
    ) {
      // Two+ independent non-syndicated newsrooms can raise factual event corroboration
      verificationStatus = 'confirmed'
    }

    const relevanceScore = computeRelevanceScore({
      publishedAt: lead.raw.publishedAt,
      nowMs: options.nowMs,
      category,
      publisherTier: lead.raw.publisherTier,
      verificationStatus,
      independentSourceCount,
      teams: entities.teams,
      competitions: entities.competitions,
      players: entities.players,
      reliabilityWeight: sourceCfg?.reliabilityWeight ?? 5,
    })

    const publishedMs = lead.raw.publishedAt ? Date.parse(lead.raw.publishedAt) : null
    const ageHours = publishedMs !== null ? (options.nowMs - publishedMs) / 3_600_000 : null

    const breaking =
      ageHours !== null &&
      ageHours <= 6 &&
      (category === 'breaking' ||
        category === 'managerial-changes' ||
        category === 'confirmed-signings' ||
        (verificationStatus === 'confirmed' &&
          (category === 'injuries' || category === 'suspensions' || category === 'lineups')))

    const trending = independentSourceCount >= 2 || (relevanceScore >= 62 && ageHours !== null && ageHours <= 24)

    const relatedSources = rankedMembers.slice(1, 5).map((m) => ({
      publisher: m.raw.publisher,
      url: m.raw.url,
      publishedAt: m.raw.publishedAt,
      originality: m.classification.originality,
      tier: m.raw.publisherTier,
    }))

    return {
      id,
      clusterId: cluster.id,
      title: lead.raw.title,
      publisher: lead.raw.publisher,
      sourceId: lead.raw.sourceId,
      sourceName: lead.raw.sourceName,
      publisherTier: lead.raw.publisherTier,
      region: lead.raw.region,
      url: lead.raw.url,
      publishedAt: lead.raw.publishedAt,
      timestampMissing: lead.raw.timestampMissing,
      timeLabel: lead.raw.publishedAt ? formatRelativeTime(lead.raw.publishedAt, options.nowMs) : 'Date unlisted',
      category,
      categoryLabel: NEWS_CATEGORY_LABELS[category],
      tag: lead.classification.legacyTag,
      verificationStatus,
      originality: lead.classification.originality,
      coverage,
      independentSourceCount,
      isSyndicatedCopy: lead.isSyndicatedCopy,
      syndicatedFromPublisher: lead.syndicatedFromPublisher,
      excerpt: lead.raw.excerpt,
      imageUrl: lead.raw.imageUrl,
      teams: entities.teams,
      competitions: entities.competitions,
      players: entities.players,
      relevanceScore,
      breaking,
      trending,
      viaGoogleNews: lead.raw.viaGoogleNews,
      relatedSources,
      cached: false,
      stale: false,
      adminOverridden: Boolean(override),
    }
  })

  articles.sort((a, b) => {
    if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore
    const aMs = a.publishedAt ? Date.parse(a.publishedAt) : 0
    const bMs = b.publishedAt ? Date.parse(b.publishedAt) : 0
    return bMs - aMs
  })

  return {
    articles: articles.slice(0, options.maxArticles ?? MAX_STORED_ARTICLES),
    exactDuplicatesRemoved,
    nearDuplicatesClustered,
    syndicatedCopiesFlagged,
  }
}

async function waitForHostRateLimit(hostname: string, minIntervalMs = 150): Promise<void> {
  const prev = lastHostFetchMs.get(hostname) ?? 0
  const elapsed = Date.now() - prev
  if (elapsed < minIntervalMs) {
    await new Promise((resolve) => setTimeout(resolve, minIntervalMs - elapsed))
  }
  lastHostFetchMs.set(hostname, Date.now())
}

async function fetchSourceWithRetry(source: NewsSourceConfig): Promise<RawParsedArticle[]> {
  const parsed = new URL(source.url)
  if (parsed.protocol !== 'https:' || !ALLOWED_NEWS_HOSTS.has(parsed.hostname)) {
    throw new Error(`Blocked disallowed news host: ${parsed.hostname}`)
  }

  let lastError: Error | null = null
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await waitForHostRateLimit(parsed.hostname, source.minIntervalMs ?? (parsed.hostname === 'news.google.com' ? 220 : 120))
    try {
      const response = await fetch(source.url, {
        headers: {
          Accept:
            source.kind === 'espn-json'
              ? 'application/json'
              : 'application/rss+xml, application/atom+xml, application/xml, text/xml',
          'User-Agent': 'Mozilla/5.0 (compatible; Parliabet/1.0; news reader)',
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: 'no-store',
      })
      if (!response.ok) {
        // Never retry permanent client blocks (401/403/404)
        const err = new Error(`HTTP ${response.status}`)
        if (response.status >= 400 && response.status < 500 && response.status !== 429) {
          throw Object.assign(err, { fatal: true })
        }
        throw err
      }
      if (source.kind === 'espn-json') {
        const json = await response.json()
        return parseEspnNewsJson(json, source)
      }
      const xml = await response.text()
      return parseFeedXml(xml, source)
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Fetch failed')
      lastError = err
      if ((err as { fatal?: boolean }).fatal || attempt === 1) break
      // Exponential backoff before single retry
      await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)))
    }
  }
  throw lastError ?? new Error('Unknown feed error')
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let index = 0
  async function runNext() {
    while (index < items.length) {
      const current = index
      index += 1
      results[current] = await worker(items[current])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => runNext()))
  return results
}

function readDiskCache(): PniSnapshot | null {
  try {
    if (!existsSync(CACHE_PATH)) return null
    const parsed = JSON.parse(readFileSync(CACHE_PATH, 'utf-8')) as PniSnapshot
    if (parsed?.contractVersion === 'pni-1.0.0' && Array.isArray(parsed.articles)) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

function writeDiskCache(snapshot: PniSnapshot): void {
  try {
    writeFileSync(CACHE_PATH, JSON.stringify(snapshot), { encoding: 'utf-8', mode: 0o600 })
  } catch {
    // Ignore read-only filesystem
  }
}

function countArchiveLines(): number {
  try {
    if (!existsSync(ARCHIVE_PATH)) return 0
    const content = readFileSync(ARCHIVE_PATH, 'utf-8')
    return content ? content.trim().split('\n').length : 0
  } catch {
    return 0
  }
}

function appendToArchive(articles: PniArticle[], capturedAt: string): number {
  try {
    const existingLines = existsSync(ARCHIVE_PATH)
      ? readFileSync(ARCHIVE_PATH, 'utf-8').trim().split('\n').filter(Boolean)
      : []
    const existingIds = new Set<string>()
    for (const line of existingLines) {
      try {
        const row = JSON.parse(line) as { id?: string }
        if (row.id) existingIds.add(row.id)
      } catch {
        // skip malformed line
      }
    }

    const newLines: string[] = []
    for (const art of articles) {
      if (existingIds.has(art.id)) continue
      existingIds.add(art.id)
      // Store permitted metadata ONLY — never full article body
      newLines.push(
        JSON.stringify({
          id: art.id,
          clusterId: art.clusterId,
          title: art.title,
          publisher: art.publisher,
          publisherTier: art.publisherTier,
          region: art.region,
          url: art.url,
          publishedAt: art.publishedAt,
          timestampMissing: art.timestampMissing,
          capturedAt,
          category: art.category,
          categoryLabel: art.categoryLabel,
          verificationStatus: art.verificationStatus,
          independentSourceCount: art.independentSourceCount,
          teams: art.teams,
          competitions: art.competitions,
          players: art.players,
        }),
      )
    }

    if (newLines.length === 0) return existingLines.length
    const merged = [...existingLines, ...newLines].slice(-MAX_ARCHIVE_LINES)
    writeFileSync(ARCHIVE_PATH, `${merged.join('\n')}\n`, { encoding: 'utf-8', mode: 0o600 })
    return merged.length
  } catch {
    return 0
  }
}

export function getPniArchive(options?: { limit?: number; category?: string; query?: string }): Array<{
  id: string
  title: string
  publisher: string
  region: SourceRegion
  url: string
  publishedAt: string | null
  capturedAt: string
  category: NewsCategory
  categoryLabel: string
  verificationStatus: VerificationStatus
  teams: Array<{ id: string; name: string }>
}> {
  try {
    if (!existsSync(ARCHIVE_PATH)) return []
    const lines = readFileSync(ARCHIVE_PATH, 'utf-8').trim().split('\n').filter(Boolean)
    const rows = lines
      .map((line) => {
        try {
          return JSON.parse(line) as ReturnType<typeof getPniArchive>[number]
        } catch {
          return null
        }
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .reverse()

    const q = options?.query?.trim().toLowerCase() ?? ''
    const cat = options?.category?.trim() ?? ''
    const filtered = rows.filter((row) => {
      if (cat && cat !== 'all' && row.category !== cat) return false
      if (q && !`${row.title} ${row.publisher}`.toLowerCase().includes(q)) return false
      return true
    })
    return filtered.slice(0, Math.min(options?.limit ?? 80, 200))
  } catch {
    return []
  }
}

function buildStats(
  articles: PniArticle[],
  events: PredictionNewsEvent[],
  counters: {
    totalCollected: number
    exactDuplicatesRemoved: number
    nearDuplicatesClustered: number
    syndicatedCopiesFlagged: number
    failedRequests: number
    archivedCount: number
  },
): PniStats {
  const byCategory = emptyCategoryCounts()
  const byRegion = emptyRegionCounts()
  const byVerification = emptyVerificationCounts()
  let missingTimestampCount = 0

  for (const art of articles) {
    byCategory[art.category] = (byCategory[art.category] ?? 0) + 1
    byRegion[art.region] = (byRegion[art.region] ?? 0) + 1
    byVerification[art.verificationStatus] = (byVerification[art.verificationStatus] ?? 0) + 1
    if (art.timestampMissing) missingTimestampCount += 1
  }

  const confirmedEventsCount = events.filter((e) => e.verificationStatus === 'confirmed').length
  const unverifiedEventsCount = articles.filter(
    (a) => a.verificationStatus === 'rumour' || a.verificationStatus === 'unverified',
  ).length

  return {
    totalCollected: counters.totalCollected,
    exactDuplicatesRemoved: counters.exactDuplicatesRemoved,
    nearDuplicatesClustered: counters.nearDuplicatesClustered,
    syndicatedCopiesFlagged: counters.syndicatedCopiesFlagged,
    articlesPublished: articles.length,
    missingTimestampCount,
    archivedCount: counters.archivedCount,
    failedRequests: counters.failedRequests,
    confirmedEventsCount,
    unverifiedEventsCount,
    byCategory,
    byRegion,
    byVerification,
  }
}

async function refreshSnapshot(): Promise<PniSnapshot> {
  const nowMs = Date.now()
  const generatedAt = new Date(nowMs).toISOString()
  const admin = getAdminConfig()
  const disabledSet = new Set(admin.disabledSourceIds)

  const enabledSources = DEFAULT_NEWS_SOURCES.filter((s) => !disabledSet.has(s.id))
  for (const source of DEFAULT_NEWS_SOURCES) {
    const rec = sourceHealthMap.get(source.id)
    if (!rec) continue
    rec.enabled = !disabledSet.has(source.id)
    if (!rec.enabled) rec.status = 'disabled'
  }

  let totalCollected = 0
  let failedRequests = 0
  const allRaw: RawParsedArticle[] = []

  await runWithConcurrency(enabledSources, CONCURRENCY_LIMIT, async (source) => {
    const rec = sourceHealthMap.get(source.id)!
    const t0 = Date.now()
    rec.lastAttemptAt = new Date(t0).toISOString()
    try {
      const items = await fetchSourceWithRetry(source)
      rec.latencyMs = Date.now() - t0
      rec.lastSuccessAt = new Date().toISOString()
      rec.lastErrorReason = null
      rec.itemsCollected = items.length
      rec.itemsAccepted = items.length
      rec.consecutiveFailures = 0
      rec.status = items.length > 0 ? 'ok' : 'degraded'
      totalCollected += items.length
      allRaw.push(...items)
    } catch (error) {
      rec.latencyMs = Date.now() - t0
      rec.lastErrorAt = new Date().toISOString()
      rec.lastErrorReason = error instanceof Error ? error.message.slice(0, 120) : 'Unavailable'
      rec.consecutiveFailures += 1
      rec.status = 'unavailable'
      failedRequests += 1
    }
  })

  if (allRaw.length === 0) {
    const fallback = memorySnapshot ?? readDiskCache()
    if (fallback && fallback.articles.length > 0) {
      const staleSnapshot: PniSnapshot = {
        ...fallback,
        dataMode: 'stale',
        expiresAt: new Date(nowMs + 60_000).toISOString(),
        sources: [...sourceHealthMap.values()].map((s) => ({ ...s })),
        articles: fallback.articles.map((a) => ({ ...a, cached: true, stale: true })),
        staleNote: 'Live news sources did not respond. Showing the last cached edition.',
      }
      memorySnapshot = staleSnapshot
      return staleSnapshot
    }

    const emptyStats = buildStats([], [], {
      totalCollected: 0,
      exactDuplicatesRemoved: 0,
      nearDuplicatesClustered: 0,
      syndicatedCopiesFlagged: 0,
      failedRequests,
      archivedCount: countArchiveLines(),
    })

    const unavailableSnapshot: PniSnapshot = {
      contractVersion: 'pni-1.0.0',
      generatedAt,
      expiresAt: new Date(nowMs + 60_000).toISOString(),
      refreshIntervalMs: PNI_REFRESH_INTERVAL_MS,
      dataMode: 'unavailable',
      articles: [],
      predictionEvents: [],
      sources: [...sourceHealthMap.values()].map((s) => ({ ...s })),
      stats: emptyStats,
      staleNote: 'News feeds are temporarily unavailable. No fabricated headlines are shown.',
    }
    memorySnapshot = unavailableSnapshot
    return unavailableSnapshot
  }

  const processed = clusterAndScoreArticles(allRaw, {
    nowMs,
    overrides: admin.overrides,
    maxArticles: MAX_STORED_ARTICLES,
  })

  const archivedCount = appendToArchive(processed.articles, generatedAt)
  const predictionEvents = extractPredictionEvents(processed.articles, generatedAt)
  const stats = buildStats(processed.articles, predictionEvents, {
    totalCollected,
    exactDuplicatesRemoved: processed.exactDuplicatesRemoved,
    nearDuplicatesClustered: processed.nearDuplicatesClustered,
    syndicatedCopiesFlagged: processed.syndicatedCopiesFlagged,
    failedRequests,
    archivedCount,
  })

  const snapshot: PniSnapshot = {
    contractVersion: 'pni-1.0.0',
    generatedAt,
    expiresAt: new Date(nowMs + PNI_REFRESH_INTERVAL_MS).toISOString(),
    refreshIntervalMs: PNI_REFRESH_INTERVAL_MS,
    dataMode: 'live',
    articles: processed.articles,
    predictionEvents,
    sources: [...sourceHealthMap.values()].map((s) => ({ ...s })),
    stats,
    staleNote: null,
  }

  memorySnapshot = snapshot
  writeDiskCache(snapshot)
  return snapshot
}

export async function getPniSnapshot(options?: { forceRefresh?: boolean }): Promise<PniSnapshot> {
  const nowMs = Date.now()
  if (!options?.forceRefresh) {
    if (memorySnapshot && Date.parse(memorySnapshot.expiresAt) > nowMs) {
      return {
        ...memorySnapshot,
        dataMode: memorySnapshot.dataMode === 'live' ? 'cached' : memorySnapshot.dataMode,
        articles: memorySnapshot.articles.map((a) => ({
          ...a,
          cached: true,
          timeLabel: a.publishedAt ? formatRelativeTime(a.publishedAt, nowMs) : 'Date unlisted',
        })),
      }
    }
    if (!memorySnapshot) {
      const disk = readDiskCache()
      if (disk && Date.parse(disk.expiresAt) > nowMs) {
        memorySnapshot = disk
        return {
          ...disk,
          dataMode: 'cached',
          articles: disk.articles.map((a) => ({
            ...a,
            cached: true,
            timeLabel: a.publishedAt ? formatRelativeTime(a.publishedAt, nowMs) : 'Date unlisted',
          })),
        }
      }
    }
  }

  if (!inFlightRefresh) {
    inFlightRefresh = refreshSnapshot().finally(() => {
      inFlightRefresh = null
    })
  }
  return inFlightRefresh
}

export function filterPniArticles(
  articles: PniArticle[],
  options: PniFilterOptions = {},
): PniArticle[] {
  const query = options.query?.trim().toLowerCase() ?? ''
  const publisher = options.publisher?.trim().toLowerCase() ?? ''
  const competition = options.competition?.trim().toLowerCase() ?? ''
  const team = options.team?.trim() ?? ''

  const filtered = articles.filter((art) => {
    if (options.breakingOnly && !art.breaking) return false
    if (options.trendingOnly && !art.trending) return false
    if (
      options.transferCentre &&
      art.category !== 'transfers' &&
      art.category !== 'transfer-rumours' &&
      art.category !== 'confirmed-signings'
    ) {
      return false
    }
    if (
      options.squadWatch &&
      art.category !== 'injuries' &&
      art.category !== 'suspensions' &&
      art.category !== 'lineups' &&
      art.category !== 'managerial-changes'
    ) {
      return false
    }
    if (options.category && options.category !== 'all' && art.category !== options.category) {
      return false
    }
    if (options.region && options.region !== 'all' && art.region !== options.region) {
      return false
    }
    if (
      options.verification &&
      options.verification !== 'all' &&
      art.verificationStatus !== options.verification
    ) {
      return false
    }
    if (publisher && publisher !== 'all' && !art.publisher.toLowerCase().includes(publisher)) {
      return false
    }
    if (
      competition &&
      competition !== 'all' &&
      !art.competitions.some(
        (c) => c.id.toLowerCase() === competition || c.name.toLowerCase().includes(competition),
      )
    ) {
      return false
    }
    if (team && team !== 'all' && !articleMatchesTeam(art, team)) {
      return false
    }
    if (query) {
      const hay = [
        art.title,
        art.publisher,
        art.excerpt ?? '',
        art.categoryLabel,
        ...art.teams.map((t) => t.name),
        ...art.players.map((p) => p.name),
        ...art.competitions.map((c) => c.name),
      ]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(query)) return false
    }
    return true
  })

  const offset = Math.max(0, options.offset ?? 0)
  const limit = Math.min(Math.max(1, options.limit ?? 80), 200)
  return filtered.slice(offset, offset + limit)
}

export async function getPniNewsForTeam(
  teamName: string,
  leagueSlug?: string,
  limit = 8,
): Promise<PniArticle[]> {
  const snapshot = await getPniSnapshot()
  return snapshot.articles
    .filter((art) => articleMatchesTeam(art, teamName, leagueSlug))
    .slice(0, limit)
}

export async function getPniNewsForMatch(
  homeName: string,
  awayName: string,
  leagueSlug?: string,
  limit = 8,
): Promise<PniArticle[]> {
  const snapshot = await getPniSnapshot()
  const matched = snapshot.articles.filter(
    (art) =>
      articleMatchesTeam(art, homeName, leagueSlug) ||
      articleMatchesTeam(art, awayName, leagueSlug),
  )

  // Prioritise articles mentioning BOTH clubs and squad-availability updates
  return matched
    .sort((a, b) => {
      const aBoth =
        Number(articleMatchesTeam(a, homeName, leagueSlug)) +
        Number(articleMatchesTeam(a, awayName, leagueSlug))
      const bBoth =
        Number(articleMatchesTeam(b, homeName, leagueSlug)) +
        Number(articleMatchesTeam(b, awayName, leagueSlug))
      if (bBoth !== aBoth) return bBoth - aBoth
      const aSquad = a.category === 'injuries' || a.category === 'suspensions' || a.category === 'lineups' ? 1 : 0
      const bSquad = b.category === 'injuries' || b.category === 'suspensions' || b.category === 'lineups' ? 1 : 0
      if (bSquad !== aSquad) return bSquad - aSquad
      return b.relevanceScore - a.relevanceScore
    })
    .slice(0, limit)
}

/**
 * Leakage-safe prediction-engine event reader.
 * Strictly returns only events published at or before `asOfIso` (when supplied).
 */
export async function getVerifiedPredictionEvents(options?: {
  asOfIso?: string
  entityId?: string
  leagueSlug?: string
}): Promise<PredictionNewsEvent[]> {
  const snapshot = await getPniSnapshot()
  const cutoffMs = options?.asOfIso ? Date.parse(options.asOfIso) : null

  return snapshot.predictionEvents.filter((event) => {
    if (event.verificationStatus === 'rumour' || event.verificationStatus === 'unverified') {
      return false
    }
    if (cutoffMs !== null && Number.isFinite(cutoffMs)) {
      if (!event.publishedAt) return false
      const pubMs = Date.parse(event.publishedAt)
      if (!Number.isFinite(pubMs) || pubMs > cutoffMs) return false
    }
    if (options?.entityId && event.entity.id !== options.entityId) return false
    if (options?.leagueSlug && event.entity.leagueSlug !== options.leagueSlug) return false
    return true
  })
}
