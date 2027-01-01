import { decodeEntities, stripTags } from '../format'
import type { NewsSourceConfig, RawParsedArticle } from './types'

const MAX_XML_BYTES = 2_600_000 // ~2.5 MiB hard ceiling
const MAX_ITEMS_PER_FEED = 60
const MAX_EXCERPT_LEN = 240
const MAX_TITLE_LEN = 240

const BLOCKED_IP_PATTERN =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?|\[?fe80:|\[?fc00:|\[?fd00:)/i

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'ocid',
  'ref',
  'source',
  'taid',
])

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?)/gi,
  /system\s*:\s*/gi,
  /assistant\s*:\s*/gi,
  /<\/?(system|instruction|tool|function)[^>]*>/gi,
]

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 2048) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    if (!parsed.hostname || BLOCKED_IP_PATTERN.test(parsed.hostname)) return null
    // Reject embedded credentials
    if (parsed.username || parsed.password) return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function canonicalizeUrl(url: string): string {
  try {
    const parsed = new URL(url)
    parsed.hash = ''
    for (const key of [...parsed.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key)
      }
    }
    const normalized = parsed.toString()
    return normalized.endsWith('/') ? normalized.slice(0, -1) : normalized
  } catch {
    return url
  }
}

/**
 * Cleans untrusted external feed text into plain display text.
 * Strips active HTML tags, control characters, and neutralizes prompt-like directives.
 */
export function sanitizePlainText(input: string, maxLen: number): string {
  if (!input) return ''
  // Remove CDATA wrapper and decode entities once, then strip any decoded tags
  let cleaned = decodeEntities(input)
  cleaned = cleaned
    .replace(/<(script|style|iframe|object|embed|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
  cleaned = stripTags(cleaned)
  // Second decode pass only handles residual typographic entities, never executes HTML
  cleaned = cleaned
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    cleaned = cleaned.replace(pattern, '')
  }

  cleaned = cleaned.replace(/\s+/g, ' ').trim()
  if (cleaned.length <= maxLen) return cleaned
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`
}

export function normalizeHeadline(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘'`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Strict timestamp parser: returns ISO string or null.
 * NEVER fabricates or substitutes the current time for missing/invalid dates.
 */
export function parseStrictTimestamp(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null
  const trimmed = raw.trim()
  const ms = Date.parse(trimmed)
  if (!Number.isFinite(ms)) return null
  // Reject implausible dates (pre-2000 or > 48h in the future)
  const minMs = Date.UTC(2000, 0, 1)
  const maxMs = Date.now() + 48 * 3_600_000
  if (ms < minMs || ms > maxMs) return null
  return new Date(ms).toISOString()
}

function normalizePublisherName(raw: string, fallback: string): string {
  const cleaned = sanitizePlainText(raw, 80)
  if (!cleaned) return fallback
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      return new URL(cleaned).hostname.replace(/^www\./i, '')
    } catch {
      return fallback
    }
  }
  return cleaned
}

function extractXmlTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  return match ? match[1] : ''
}

function extractAtomLink(block: string): string {
  const relAlt = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i)
  if (relAlt?.[1]) return relAlt[1]
  const anyHref = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i)
  if (anyHref?.[1]) return anyHref[1]
  return extractXmlTag(block, 'link')
}

function assertSafeXml(xml: string): void {
  if (xml.length > MAX_XML_BYTES) {
    throw new Error('XML payload exceeded safe size limit')
  }
  // Reject DTD / external entity definitions to block XXE & billion-laughs attacks.
  if (/<!DOCTYPE\b|<!ENTITY\b/i.test(xml)) {
    throw new Error('Unsafe XML declaration rejected (DOCTYPE/ENTITY)')
  }
}

export function parseFeedXml(xml: string, source: NewsSourceConfig): RawParsedArticle[] {
  assertSafeXml(xml)

  const rssBlocks = xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi) ?? []
  const atomBlocks =
    rssBlocks.length === 0 ? xml.match(/<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi) ?? [] : []
  const isAtom = rssBlocks.length === 0 && atomBlocks.length > 0
  const blocks = (isAtom ? atomBlocks : rssBlocks).slice(0, MAX_ITEMS_PER_FEED)

  const results: RawParsedArticle[] = []

  for (const block of blocks) {
    const rawTitle = extractXmlTag(block, 'title')
    const rawSourceAttr = extractXmlTag(block, 'source')
    const rawLink = isAtom ? extractAtomLink(block) : extractXmlTag(block, 'link')
    const rawGuid = extractXmlTag(block, isAtom ? 'id' : 'guid')
    const rawDate = isAtom
      ? extractXmlTag(block, 'published') || extractXmlTag(block, 'updated')
      : extractXmlTag(block, 'pubDate') || extractXmlTag(block, 'dc:date') || extractXmlTag(block, 'updated')
    const rawDescription =
      extractXmlTag(block, 'description') || extractXmlTag(block, 'summary')

    const parsedSourceAttr = rawSourceAttr ? normalizePublisherName(rawSourceAttr, '') : ''
    const publisher = source.viaGoogleNews && parsedSourceAttr
      ? parsedSourceAttr
      : source.publisher

    let title = sanitizePlainText(rawTitle, MAX_TITLE_LEN)
    if (publisher && source.viaGoogleNews) {
      title = title.replace(new RegExp(`\\s+[-–—|]\\s+${escapeRegExp(publisher)}$`, 'i'), '').trim()
    }
    if (title.length < 12) continue

    const decodedUrl = decodeEntities(rawLink).trim()
    const safeUrl = sanitizeExternalUrl(decodedUrl)
    if (!safeUrl) continue

    const publishedAt = parseStrictTimestamp(decodeEntities(stripTags(rawDate)))
    const excerpt =
      source.allowExcerpt && rawDescription
        ? (() => {
            const text = sanitizePlainText(rawDescription, MAX_EXCERPT_LEN)
            // Drop boilerplate excerpts that merely repeat the headline
            if (!text || text.length < 24 || normalizeHeadline(text) === normalizeHeadline(title)) {
              return null
            }
            return text
          })()
        : null

    results.push({
      sourceId: source.id,
      sourceName: source.name,
      publisher,
      publisherTier: source.tier,
      region: source.region,
      title,
      normalizedTitle: normalizeHeadline(title),
      url: safeUrl,
      canonicalUrl: canonicalizeUrl(safeUrl),
      publishedAt,
      timestampMissing: publishedAt === null,
      excerpt,
      // Image URLs stay null unless explicitly permitted and verified
      imageUrl: null,
      viaGoogleNews: source.viaGoogleNews,
      rawSourceAttribute: parsedSourceAttr || null,
      rawGuid: rawGuid ? sanitizePlainText(rawGuid, 200) || null : null,
    })
  }

  return results
}

type EspnNewsJson = {
  articles?: Array<{
    id?: string | number
    headline?: string
    description?: string
    published?: string
    lastModified?: string
    links?: {
      web?: { href?: string }
    }
    byline?: string
  }>
}

export function parseEspnNewsJson(payload: unknown, source: NewsSourceConfig): RawParsedArticle[] {
  const data = payload as EspnNewsJson
  if (!data || !Array.isArray(data.articles)) return []

  const results: RawParsedArticle[] = []
  for (const item of data.articles.slice(0, MAX_ITEMS_PER_FEED)) {
    const title = sanitizePlainText(item.headline ?? '', MAX_TITLE_LEN)
    if (title.length < 12) continue

    const rawUrl = item.links?.web?.href ?? ''
    const safeUrl = sanitizeExternalUrl(rawUrl)
    if (!safeUrl) continue

    const publishedAt = parseStrictTimestamp(item.published ?? item.lastModified ?? null)
    const excerpt =
      source.allowExcerpt && item.description
        ? sanitizePlainText(item.description, MAX_EXCERPT_LEN) || null
        : null

    results.push({
      sourceId: source.id,
      sourceName: source.name,
      publisher: source.publisher,
      publisherTier: source.tier,
      region: source.region,
      title,
      normalizedTitle: normalizeHeadline(title),
      url: safeUrl,
      canonicalUrl: canonicalizeUrl(safeUrl),
      publishedAt,
      timestampMissing: publishedAt === null,
      excerpt,
      imageUrl: null,
      viaGoogleNews: false,
      rawSourceAttribute: item.byline ? sanitizePlainText(item.byline, 80) : null,
      rawGuid: item.id !== undefined ? String(item.id) : null,
    })
  }
  return results
}
