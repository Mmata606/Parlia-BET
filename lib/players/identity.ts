import type { VerifiedPlayerImage } from './types'

/**
 * Strict HTTPS allowlist for verified player and manager photographs.
 * Prevents untrusted hotlinks or unsafe URL schemes.
 */
export const ALLOWED_IMAGE_HOSTS = new Set([
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'commons.wikimedia.org',
  'r2.thesportsdb.com',
  'www.thesportsdb.com',
  'a.espncdn.com',
  'secure.espncdn.com',
])

export function isAllowedImageUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') return null
    if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) return null
    return parsed.toString()
  } catch {
    return null
  }
}

/**
 * Strips HTML tags and control characters from external license/credit strings
 * so attribution is always safe plain text.
 */
export function sanitizeAttribution(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return ''
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 140)
}

export function normalizePersonName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ø/g, 'o')
    .replace(/ß/g, 'ss')
    .replace(/ł/g, 'l')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/['-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function canonicalPlayerSlug(name: string, clubName?: string): string {
  const base = normalizePersonName(name).replace(/\s+/g, '-')
  if (base) return base
  if (clubName) return `player-${normalizePersonName(clubName).replace(/\s+/g, '-')}`
  return 'unknown-player'
}

export function namesMatchStrictly(candidate: string, target: string): boolean {
  const a = normalizePersonName(candidate)
  const b = normalizePersonName(target)
  if (!a || !b) return false
  if (a === b) return true

  const aParts = a.split(' ').filter(Boolean)
  const bParts = b.split(' ').filter(Boolean)
  if (aParts.length < 2 || bParts.length < 2) return false

  // Surname must match exactly and at least one given name must overlap (rejects homonyms)
  const aLast = aParts[aParts.length - 1]
  const bLast = bParts[bParts.length - 1]
  if (aLast !== bLast) return false

  const aFirst = aParts[0]
  const bFirst = bParts[0]
  if (aFirst === bFirst) return true
  return (aFirst.length >= 3 && bFirst.startsWith(aFirst)) || (bFirst.length >= 3 && aFirst.startsWith(bFirst))
}

const FOOTBALL_ROLE_TERMS = [
  'football',
  'soccer',
  'goalkeeper',
  'defender',
  'midfielder',
  'forward',
  'striker',
  'winger',
  'coach',
  'manager',
]

export function verifyCandidateIdentity(input: {
  targetName: string
  targetClub?: string
  targetSport?: string
  candidateName: string
  candidateSport?: string
  candidateTeam?: string
  candidateDescription?: string
}): boolean {
  if (!namesMatchStrictly(input.candidateName, input.targetName)) {
    return false
  }

  // Reject non-football sportspeople (homonym protection)
  if (input.candidateSport) {
    const sportLower = input.candidateSport.toLowerCase()
    if (!sportLower.includes('soccer') && !sportLower.includes('football')) {
      return false
    }
  }

  if (input.candidateDescription) {
    const desc = input.candidateDescription.toLowerCase()
    const isFootballer = FOOTBALL_ROLE_TERMS.some((term) => desc.includes(term))
    if (!isFootballer && (desc.includes('actor') || desc.includes('musician') || desc.includes('politician') || desc.includes('cricketer') || desc.includes('rugby') || desc.includes('basketball') || desc.includes('tennis') || desc.includes('boxer'))) {
      return false
    }
  }

  // When both club strings are provided and long, require loose token overlap
  if (input.targetClub && input.candidateTeam) {
    const tClub = normalizePersonName(input.targetClub).replace(/\b(fc|cf|sc|ac|afc|club|united|city)\b/g, ' ').trim()
    const cClub = normalizePersonName(input.candidateTeam).replace(/\b(fc|cf|sc|ac|afc|club|united|city)\b/g, ' ').trim()
    if (tClub.length >= 4 && cClub.length >= 4) {
      const tTokens = tClub.split(' ').filter((t) => t.length >= 3)
      const cTokens = cClub.split(' ').filter((t) => t.length >= 3)
      if (tTokens.length > 0 && cTokens.length > 0) {
        const overlap = tTokens.some((tok) => cTokens.includes(tok))
        if (!overlap && !cClub.includes('retired') && !cClub.includes('free agent')) {
          return false
        }
      }
    }
  }

  return true
}

export function emptyPlayerImage(): VerifiedPlayerImage {
  return {
    url: null,
    source: 'none',
    kind: 'none',
    verified: false,
    attribution: 'No verified photograph available',
    license: 'Neutral silhouette fallback',
    fetchedAt: new Date().toISOString(),
  }
}

export function formatImageSourceLabel(image: VerifiedPlayerImage): string {
  if (!image.verified || !image.url) return 'No verified photo'
  const sourceName =
    image.source === 'thesportsdb'
      ? 'TheSportsDB'
      : image.source === 'wikimedia'
        ? 'Wikimedia Commons'
        : image.source === 'espn'
          ? 'ESPN'
          : 'Verified source'
  const cleanAttr = sanitizeAttribution(image.attribution)
  const deduped = cleanAttr
    .replace(new RegExp(`^${sourceName}\\s*[:·-]?\\s*`, 'i'), '')
    .trim()
  if (!deduped || deduped.toLowerCase() === sourceName.toLowerCase()) {
    return `Verified photo via ${sourceName}`
  }
  return `Verified photo via ${sourceName} · ${deduped}`
}
