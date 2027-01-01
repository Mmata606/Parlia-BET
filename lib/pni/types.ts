export const PNI_CATEGORIES = [
  'breaking',
  'transfers',
  'transfer-rumours',
  'confirmed-signings',
  'injuries',
  'suspensions',
  'lineups',
  'managerial-changes',
  'match-previews',
  'match-reports',
  'competition-news',
  'club-announcements',
  'general',
] as const

export type NewsCategory = (typeof PNI_CATEGORIES)[number]

export const NEWS_CATEGORY_LABELS: Record<NewsCategory, string> = {
  breaking: 'Breaking news',
  transfers: 'Transfers',
  'transfer-rumours': 'Transfer rumours',
  'confirmed-signings': 'Confirmed signings',
  injuries: 'Injuries',
  suspensions: 'Suspensions',
  lineups: 'Lineups',
  'managerial-changes': 'Managerial changes',
  'match-previews': 'Match previews',
  'match-reports': 'Match reports',
  'competition-news': 'Competition news',
  'club-announcements': 'Club announcements',
  general: 'General football news',
}

export type SourceRegion = 'international' | 'south-africa' | 'africa'

export type SourceKind = 'rss' | 'atom' | 'espn-json' | 'google-news-rss'

export type SourceTier = 'official' | 'tier1' | 'tier2' | 'aggregator'

export type VerificationStatus = 'confirmed' | 'reported' | 'rumour' | 'unverified'

export type SyndicationStatus = 'original' | 'syndicated' | 'wire-aggregate' | 'unknown'

export type NewsSourceConfig = {
  id: string
  name: string
  publisher: string
  url: string
  kind: SourceKind
  region: SourceRegion
  tier: SourceTier
  enabledByDefault: boolean
  /** Whether publisher terms/feed metadata allow short excerpts (never full articles). */
  allowExcerpt: boolean
  /** Whether publisher RSS exposes safe permitted thumbnail images. */
  allowImage: boolean
  /** True when retrieved via Google News RSS query because direct RSS is unavailable/restricted. */
  viaGoogleNews: boolean
  /** Documented note on direct RSS availability or usage policy. */
  policyNote: string
  /** Optional query label for display in Admin Centre. */
  defaultCategoryHint?: NewsCategory
  /** Minimum polite delay between fetches to this host (ms). */
  minIntervalMs?: number
  /** Reliability score (0-10) for ranking only; never overrides verification rules. */
  reliabilityWeight: number
}

export type UnavailableDirectSourceNote = {
  publisher: string
  directUrl: string
  status: string
  reason: string
  fallbackSourceId: string | null
}

export type RawParsedArticle = {
  sourceId: string
  sourceName: string
  publisher: string
  publisherTier: SourceTier
  region: SourceRegion
  title: string
  normalizedTitle: string
  url: string
  canonicalUrl: string
  publishedAt: string | null
  timestampMissing: boolean
  excerpt: string | null
  imageUrl: string | null
  viaGoogleNews: boolean
  rawSourceAttribute: string | null
  rawGuid: string | null
}

export type EntityMatch = {
  id: string
  name: string
  type: 'team' | 'competition' | 'player'
  leagueSlug?: string
  region?: SourceRegion
  confidence: number
}

export type PniArticle = {
  id: string
  clusterId: string
  title: string
  publisher: string
  sourceId: string
  sourceName: string
  publisherTier: SourceTier
  region: SourceRegion
  url: string
  /** ISO-8601 timestamp or null when source omitted publication date. NEVER invented. */
  publishedAt: string | null
  timestampMissing: boolean
  timeLabel: string
  category: NewsCategory
  categoryLabel: string
  /** Backwards-compatible legacy tag for existing UI components. */
  tag: string
  verificationStatus: VerificationStatus
  originality: SyndicationStatus
  /** Total publishers in cluster (including syndications). */
  coverage: number
  /** Count of DISTINCT independent newsrooms (excludes syndicated repeats). */
  independentSourceCount: number
  /** True when article appears to repeat an earlier wire/source report. */
  isSyndicatedCopy: boolean
  /** Origin source ID if identified as syndicated repeat. */
  syndicatedFromPublisher: string | null
  /** Short permitted snippet (max 240 chars, stripped of HTML) or null. */
  excerpt: string | null
  /** Safe HTTPS thumbnail only if source permits image metadata. */
  imageUrl: string | null
  teams: EntityMatch[]
  competitions: EntityMatch[]
  players: EntityMatch[]
  relevanceScore: number
  breaking: boolean
  trending: boolean
  viaGoogleNews: boolean
  /** Related cluster headlines (different publishers) for corroboration transparency. */
  relatedSources: Array<{
    publisher: string
    url: string
    publishedAt: string | null
    originality: SyndicationStatus
    tier: SourceTier
  }>
  /** True when served from cache or stale fallback. */
  cached: boolean
  stale: boolean
  adminOverridden?: boolean
}

export type PredictionNewsEventType =
  | 'injury'
  | 'suspension'
  | 'confirmed-lineup'
  | 'managerial-change'
  | 'confirmed-transfer'

export type PredictionNewsEvent = {
  eventId: string
  articleId: string
  eventType: PredictionNewsEventType
  title: string
  sourcePublisher: string
  sourceUrl: string
  sourceTier: SourceTier
  publishedAt: string | null
  capturedAt: string
  entity: {
    id: string
    name: string
    type: 'team' | 'player'
    leagueSlug?: string
  }
  verificationStatus: VerificationStatus
  independentSourceCount: number
  relevance: number
  /** Strictly false until historically validated in walk-forward replay. */
  eligibleForLiveProbabilityAdjustment: boolean
  ineligibilityReason: string
}

export type SourceHealthRecord = {
  sourceId: string
  name: string
  publisher: string
  region: SourceRegion
  tier: SourceTier
  kind: SourceKind
  viaGoogleNews: boolean
  enabled: boolean
  status: 'ok' | 'degraded' | 'unavailable' | 'disabled' | 'idle'
  lastAttemptAt: string | null
  lastSuccessAt: string | null
  lastErrorAt: string | null
  lastErrorReason: string | null
  latencyMs: number | null
  itemsCollected: number
  itemsAccepted: number
  consecutiveFailures: number
  policyNote: string
}

export type PniStats = {
  totalCollected: number
  exactDuplicatesRemoved: number
  nearDuplicatesClustered: number
  syndicatedCopiesFlagged: number
  articlesPublished: number
  missingTimestampCount: number
  archivedCount: number
  failedRequests: number
  confirmedEventsCount: number
  unverifiedEventsCount: number
  byCategory: Record<NewsCategory, number>
  byRegion: Record<SourceRegion, number>
  byVerification: Record<VerificationStatus, number>
}

export type PniSnapshot = {
  contractVersion: 'pni-1.0.0'
  generatedAt: string
  expiresAt: string
  refreshIntervalMs: number
  dataMode: 'live' | 'cached' | 'stale' | 'unavailable'
  articles: PniArticle[]
  predictionEvents: PredictionNewsEvent[]
  sources: SourceHealthRecord[]
  stats: PniStats
  staleNote: string | null
}

export type PniAdminOverride = {
  articleId: string
  category?: NewsCategory
  verificationStatus?: VerificationStatus
  updatedAt: string
  note?: string
}

export type PniAdminConfig = {
  disabledSourceIds: string[]
  overrides: Record<string, PniAdminOverride>
  updatedAt: string
}

export type PniFilterOptions = {
  category?: NewsCategory | 'all'
  region?: SourceRegion | 'all'
  team?: string
  competition?: string
  publisher?: string
  query?: string
  breakingOnly?: boolean
  trendingOnly?: boolean
  transferCentre?: boolean
  squadWatch?: boolean
  verification?: VerificationStatus | 'all'
  limit?: number
  offset?: number
}
