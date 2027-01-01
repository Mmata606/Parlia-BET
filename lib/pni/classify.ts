import { clamp } from '../format'
import type {
  EntityMatch,
  NewsCategory,
  PredictionNewsEvent,
  PredictionNewsEventType,
  PniArticle,
  RawParsedArticle,
  SourceTier,
  SyndicationStatus,
  VerificationStatus,
} from './types'

const RUMOUR_MARKERS =
  /\b(rumou?r|linked with|eyeing|wants?|could|reportedly|considering|interested in|monitoring|target|race for|plots?|weighs?|prepared to|keen on|linked to|open to|expected to|close to|nearing|poised|set to|in talks|whispers?|gossip|speculation|understanding|believe|claim|claims)\b/i

const CONFIRMED_MARKERS =
  /\b(officially|official|confirmed|confirms|completed? (a )?(signing|transfer|move|deal)|signs? (a )?(new |permanent |loan )?(contract|deal|for)|unveiled|announced|club statement|statement:|here we go|deal done|penned|extends? contract|new head coach appointed|appointed as|named new manager|part ways|parts ways|sacked|relieved of (his|her|their) duties|banned for|suspended for|hand(ed|s)? a \d+-match ban|starting xi|confirmed xi|confirmed line-?up|team news:)\b/i

const SYNDICATION_MARKERS =
  /^(report:|reports:|watch:|live:|transfer news live|transfer blog|paper talk|rumour mill|football gossip)/i

const WIRE_COPY_MARKERS = /\b(via reuters|reuters|associated press|pa media|afp|originally reported by|according to)\b/i

export function classifyArticle(article: RawParsedArticle): {
  category: NewsCategory
  legacyTag: string
  verificationStatus: VerificationStatus
  originality: SyndicationStatus
} {
  const lower = `${article.title} ${article.excerpt ?? ''}`.toLowerCase()
  const titleLower = article.title.toLowerCase()

  const isRumourLanguage = RUMOUR_MARKERS.test(titleLower)
  const isConfirmedLanguage = CONFIRMED_MARKERS.test(titleLower)
  const isOfficialSource = article.publisherTier === 'official'
  const isTier1 = article.publisherTier === 'tier1' || isOfficialSource

  // Originality / syndication assessment
  let originality: SyndicationStatus = 'unknown'
  if (isOfficialSource) {
    originality = 'original'
  } else if (WIRE_COPY_MARKERS.test(lower) || SYNDICATION_MARKERS.test(article.title.trim())) {
    originality = 'syndicated'
  } else if (article.viaGoogleNews) {
    originality = 'wire-aggregate'
  } else if (isTier1) {
    originality = 'original'
  }

  // Category classification (ordered from most specific factual signal to general)
  let category: NewsCategory = 'general'

  if (/\b(starting xi|confirmed xi|confirmed line-?up|predicted xi|line-?up|team sheet|starting lineup)\b/i.test(lower)) {
    category = 'lineups'
  } else if (/\b(suspend|suspension|red card ban|match ban|banned for|yellow card accumulation|touchline ban|disciplinary ban)\b/i.test(lower)) {
    category = 'suspensions'
  } else if (/\b(injur|ruled out|hamstring|acl|knee|ankle|calf|groin|concussion|surgery|fracture|muscle|fitness boost|scan|sidelined|out for (the season|\d+ (days|weeks|months))|doubt for)\b/i.test(lower)) {
    category = 'injuries'
  } else if (/\b(sack|sacked|axed|fired|relieved of|part(s|ed)? ways|appoints?|appointed|new manager|new head coach|resigns?|resigned|interim coach|coach exit|managerial)\b/i.test(lower)) {
    category = 'managerial-changes'
  } else if (/\b(officially signs?|confirmed signing|completed move|unveiled|signs for|joins? from|permanent deal completed|contract extension confirmed|pens? new deal)\b/i.test(titleLower) && !isRumourLanguage) {
    category = isTier1 ? 'confirmed-signings' : 'transfers'
  } else if (/\b(club statement|official announcement|official statement|announces? new|confirms? departure|confirms? appointment)\b/i.test(titleLower) && (isOfficialSource || isTier1)) {
    category = 'club-announcements'
  } else if (/\b(transfer|signing|loan|bid|offer|release clause|swap deal|contract|free agent|medical|move (to|for)|linked (with|to)|eyeing|keen on|monitors?|monitoring|fabrizio romano|ornstein|window)\b/i.test(lower)) {
    if (isRumourLanguage || /\b(rumou?r|gossip|linked|eyeing|target|interest|monitor|want|could sign|paper talk)\b/i.test(lower)) {
      category = 'transfer-rumours'
    } else if (/\b(official|confirmed|signs|unveiled|completed)\b/i.test(titleLower) && isTier1) {
      category = 'confirmed-signings'
    } else {
      category = 'transfers'
    }
  } else if (/\b(preview|prediction|odds|betting|tips?|how to watch|live stream|tv channel|kick-?off time|head-to-head|stats pack)\b/i.test(lower)) {
    category = 'match-previews'
  } else if (/\b(match report|highlights|full-?time|scores? \d+-\d+|beats? |defeats? |draws? \d+-\d+|stuns? |thrashes? |edg(es|ed) past|late winner|hat-trick)\b/i.test(titleLower)) {
    category = 'match-reports'
  } else if (/\b(fifa|uefa|caf|psl|safa|afcon|champions league|europa league|world cup|draw|fixtures released|format|rules|prize money|qualification|standings)\b/i.test(lower)) {
    category = 'competition-news'
  } else if (/\b(breaking|exclusive|just in)\b/i.test(titleLower)) {
    category = 'breaking'
  } else {
    category = 'general'
  }

  // Strict verification guard: NEVER mark a rumour as confirmed!
  let verificationStatus: VerificationStatus = 'unverified'
  if (category === 'transfer-rumours' || category === 'match-previews') {
    verificationStatus = category === 'transfer-rumours' ? 'rumour' : 'unverified'
  } else if (isOfficialSource && !isRumourLanguage) {
    verificationStatus = 'confirmed'
  } else if (isTier1 && isConfirmedLanguage && !isRumourLanguage) {
    verificationStatus = 'confirmed'
  } else if (isRumourLanguage) {
    verificationStatus = 'rumour'
  } else if (isTier1) {
    verificationStatus = 'reported'
  } else {
    verificationStatus = 'unverified'
  }

  // Backwards-compatible legacy tag for existing cards/Home UI
  let legacyTag = 'Talking point'
  if (category === 'injuries' || category === 'suspensions' || category === 'lineups') {
    legacyTag = 'Squad watch'
  } else if (category === 'transfers' || category === 'transfer-rumours' || category === 'confirmed-signings') {
    legacyTag = 'Market'
  } else if (category === 'match-previews' || category === 'match-reports') {
    legacyTag = 'Matchday'
  } else if (category === 'club-announcements' || category === 'competition-news') {
    legacyTag = 'Official'
  } else if (category === 'managerial-changes' || category === 'breaking') {
    legacyTag = 'Breaking'
  }

  return { category, legacyTag, verificationStatus, originality }
}

const CATEGORY_RELEVANCE: Record<NewsCategory, number> = {
  breaking: 14,
  injuries: 12,
  suspensions: 12,
  lineups: 13,
  'managerial-changes': 13,
  'confirmed-signings': 11,
  'club-announcements': 10,
  transfers: 7,
  'competition-news': 6,
  'match-reports': 5,
  'transfer-rumours': 2,
  general: 1,
  'match-previews': -8,
}

const TIER_WEIGHT: Record<SourceTier, number> = {
  official: 12,
  tier1: 9,
  tier2: 4,
  aggregator: 3,
}

export function computeRelevanceScore(input: {
  publishedAt: string | null
  nowMs: number
  category: NewsCategory
  publisherTier: SourceTier
  verificationStatus: VerificationStatus
  independentSourceCount: number
  teams: EntityMatch[]
  competitions: EntityMatch[]
  players: EntityMatch[]
  reliabilityWeight: number
}): number {
  let recency = 6 // Unknown timestamp gets conservative low recency rather than boosting as "new"
  if (input.publishedAt) {
    const ms = Date.parse(input.publishedAt)
    if (Number.isFinite(ms)) {
      const hours = Math.max(0, (input.nowMs - ms) / 3_600_000)
      recency = Math.max(0, 42 - hours * 1.45)
    }
  }

  const categoryScore = CATEGORY_RELEVANCE[input.category] ?? 0
  const tierScore = TIER_WEIGHT[input.publisherTier] ?? 2
  const corroboration = Math.min(20, Math.max(0, input.independentSourceCount - 1) * 7)
  const entityBoost =
    Math.min(8, input.teams.length * 3) +
    Math.min(4, input.competitions.length * 2) +
    Math.min(4, input.players.length * 2)
  const verificationBoost =
    input.verificationStatus === 'confirmed'
      ? 6
      : input.verificationStatus === 'reported'
        ? 3
        : input.verificationStatus === 'rumour'
          ? -2
          : 0

  return Math.round(
    clamp(
      recency + categoryScore + tierScore + corroboration + entityBoost + verificationBoost + input.reliabilityWeight * 0.4,
      0,
      100,
    ),
  )
}

const CATEGORY_TO_EVENT: Partial<Record<NewsCategory, PredictionNewsEventType>> = {
  injuries: 'injury',
  suspensions: 'suspension',
  lineups: 'confirmed-lineup',
  'managerial-changes': 'managerial-change',
  'confirmed-signings': 'confirmed-transfer',
}

/**
 * Extracts structured factual events for the ParliaBet Prediction Intelligence
 * interface. Strictly excludes rumours, betting tips, previews, and sentiment.
 * `eligibleForLiveProbabilityAdjustment` stays FALSE until historically
 * validated in chronological walk-forward replay with zero data leakage.
 */
export function extractPredictionEvents(
  articles: PniArticle[],
  capturedAt: string,
): PredictionNewsEvent[] {
  const events: PredictionNewsEvent[] = []
  const seenKeys = new Set<string>()

  for (const article of articles) {
    const eventType = CATEGORY_TO_EVENT[article.category]
    if (!eventType) continue
    if (article.verificationStatus === 'rumour' || article.verificationStatus === 'unverified') {
      continue
    }

    const primaryEntity =
      eventType === 'injury' || eventType === 'suspension'
        ? article.players[0] ?? article.teams[0]
        : article.teams[0] ?? article.players[0]

    if (!primaryEntity || primaryEntity.type === 'competition') continue

    const dedupeKey = `${eventType}:${primaryEntity.id}:${article.clusterId}`
    if (seenKeys.has(dedupeKey)) continue
    seenKeys.add(dedupeKey)

    events.push({
      eventId: `pni-evt-${article.id}-${eventType}`.slice(0, 96),
      articleId: article.id,
      eventType,
      title: article.title,
      sourcePublisher: article.publisher,
      sourceUrl: article.url,
      sourceTier: article.publisherTier,
      publishedAt: article.publishedAt,
      capturedAt,
      entity: {
        id: primaryEntity.id,
        name: primaryEntity.name,
        type: primaryEntity.type,
        leagueSlug: primaryEntity.leagueSlug,
      },
      verificationStatus: article.verificationStatus,
      independentSourceCount: article.independentSourceCount,
      relevance: article.relevanceScore,
      eligibleForLiveProbabilityAdjustment: false,
      ineligibilityReason:
        'Feature shadow-logged only: live probability adjustment requires historical walk-forward validation and timestamped pre-kickoff archive.',
    })
  }

  return events.sort((a, b) => b.relevance - a.relevance)
}
