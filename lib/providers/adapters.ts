import {
  LEAGUE_PROVIDER_MAP,
  canonicalMatchId,
  canonicalTeamId,
  seasonLabelOpenFootball,
} from './canonical'
import type { CanonicalMatch } from './types'

const FETCH_TIMEOUT_MS = 6500

const OPENFOOTBALL_BASE_URL = 'https://raw.githubusercontent.com/openfootball/football.json/master'

type ProviderRuntimeMeta = {
  lastSuccessAt: string | null
  lastErrorAt: string | null
  lastErrorReason: string | null
}

const runtimeMeta: Record<'openfootball', ProviderRuntimeMeta> = {
  openfootball: { lastSuccessAt: null, lastErrorAt: null, lastErrorReason: null },
}

export function getProviderRuntimeMeta() {
  return runtimeMeta
}

export function sanitizeProviderError(reason: string): string {
  return reason
    .replace(/apiKey=[^&\s]+/gi, 'apiKey=[REDACTED]')
    .replace(/token[:=]\s*[^\s,;]+/gi, 'token=[REDACTED]')
    .replace(/[a-f0-9]{24,}/gi, '[REDACTED]')
    .slice(0, 160)
}

function recordSuccess() {
  runtimeMeta.openfootball.lastSuccessAt = new Date().toISOString()
}

function recordError(reason: string) {
  runtimeMeta.openfootball.lastErrorAt = new Date().toISOString()
  runtimeMeta.openfootball.lastErrorReason = sanitizeProviderError(reason)
}

export async function fetchOpenFootballFixtures(
  leagueSlug: string,
  season: number,
): Promise<{ matches: CanonicalMatch[]; outcome: 'ok' | 'error'; reason?: string }> {
  const map = LEAGUE_PROVIDER_MAP[leagueSlug]
  if (!map) return { matches: [], outcome: 'error', reason: 'Unsupported league' }

  const folder = seasonLabelOpenFootball(season)
  const url = `${OPENFOOTBALL_BASE_URL}/${folder}/${map.openFootballFile}`
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: 'no-store',
    })
    if (!res.ok) {
      const msg = `HTTP ${res.status} (${folder}/${map.openFootballFile})`
      recordError(msg)
      return { matches: [], outcome: 'error', reason: msg }
    }
    const json = (await res.json()) as {
      matches?: Array<{
        round?: string
        date?: string
        time?: string
        team1?: string
        team2?: string
        score?: { ft?: [number, number] }
      }>
    }
    const fetchedAt = new Date().toISOString()
    const matches: CanonicalMatch[] = (json.matches ?? [])
      .map((item): CanonicalMatch | null => {
        const homeName = item.team1?.trim() ?? ''
        const awayName = item.team2?.trim() ?? ''
        const dateStr = item.date?.trim() ?? ''
        if (!homeName || !awayName || !dateStr) return null
        const isoDate = item.time ? `${dateStr}T${item.time}:00Z` : `${dateStr}T15:00:00Z`
        const ft = item.score?.ft
        const hasScore =
          Array.isArray(ft) &&
          ft.length === 2 &&
          typeof ft[0] === 'number' &&
          typeof ft[1] === 'number'
        return {
          id: canonicalMatchId(leagueSlug, season, homeName, awayName, isoDate),
          externalId: null,
          leagueSlug,
          season,
          round: item.round ?? null,
          date: isoDate,
          status: hasScore ? 'finished' : 'scheduled',
          home: {
            id: canonicalTeamId(leagueSlug, homeName),
            externalId: null,
            name: homeName,
            shortName: homeName,
            code: null,
            logo: null,
          },
          away: {
            id: canonicalTeamId(leagueSlug, awayName),
            externalId: null,
            name: awayName,
            shortName: awayName,
            code: null,
            logo: null,
          },
          homeGoals: hasScore ? ft[0] : null,
          awayGoals: hasScore ? ft[1] : null,
          venue: null,
          provider: 'openfootball',
          fetchedAt,
        }
      })
      .filter((m): m is CanonicalMatch => m !== null)

    recordSuccess()
    return { matches, outcome: 'ok' }
  } catch (err) {
    const msg = sanitizeProviderError(err instanceof Error ? err.message : 'Request failed')
    recordError(msg)
    return { matches: [], outcome: 'error', reason: msg }
  }
}
