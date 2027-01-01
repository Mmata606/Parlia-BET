import { fetchOpenFootballFixtures, getProviderRuntimeMeta } from './adapters'
import { getCacheEntry, setCacheEntry } from './cache'
import { LEAGUE_PROVIDER_MAP } from './canonical'
import type {
  CanonicalMatch,
  ProviderHealthItem,
  ProviderId,
  ProviderResult,
} from './types'

const FIXTURES_TTL_MS = 1000 * 60 * 15 // 15 min cache

export function isSupportedLeagueSlug(slug: string): boolean {
  return Boolean(LEAGUE_PROVIDER_MAP[slug])
}

export async function fetchUnifiedFixtures(
  leagueSlug: string,
  season: number,
): Promise<ProviderResult<CanonicalMatch[]>> {
  const attempted: ProviderResult<CanonicalMatch[]>['attemptedProviders'] = []
  const cacheKey = `fixtures_${leagueSlug}_${season}`
  const cached = getCacheEntry<{ provider: ProviderId; matches: CanonicalMatch[] }>(cacheKey)

  if (cached?.fresh) {
    return {
      data: cached.value.matches,
      provider: cached.value.provider,
      freshness: 'live',
      updatedAt: cached.cachedAt,
      cached: true,
      notice: `Serving cached ${cached.value.provider} fixtures.`,
      attemptedProviders: [{ provider: cached.value.provider, outcome: 'cached' }],
    }
  }

  const of = await fetchOpenFootballFixtures(leagueSlug, season)
  attempted.push({ provider: 'openfootball', outcome: of.outcome, reason: of.reason })
  if (of.outcome === 'ok' && of.matches.length > 0) {
    const updatedAt = setCacheEntry(
      cacheKey,
      { provider: 'openfootball', matches: of.matches },
      FIXTURES_TTL_MS,
    )
    return {
      data: of.matches,
      provider: 'openfootball',
      freshness: 'live',
      updatedAt,
      cached: false,
      notice: 'Public-domain fixtures from OpenFootball (no API key required).',
      attemptedProviders: attempted,
    }
  }

  if (cached?.value?.matches?.length) {
    return {
      data: cached.value.matches,
      provider: cached.value.provider,
      freshness: 'stale',
      updatedAt: cached.cachedAt,
      cached: true,
      notice: 'OpenFootball unavailable. Showing last cached fixtures.',
      attemptedProviders: attempted,
    }
  }

  return {
    data: [],
    provider: 'snapshot',
    freshness: 'unavailable',
    updatedAt: new Date().toISOString(),
    cached: false,
    notice: of.reason || 'No fixture data returned for this competition and season.',
    attemptedProviders: attempted,
  }
}

export function getProviderHealthReport(): {
  providers: ProviderHealthItem[]
  checkedAt: string
} {
  const meta = getProviderRuntimeMeta()
  const providers: ProviderHealthItem[] = [
    {
      id: 'espn',
      name: 'ESPN Public Soccer API',
      configured: true,
      requiresKey: false,
      baseUrl: 'https://site.api.espn.com/apis/site/v2/sports/soccer',
      role: 'Primary live worldwide feed (64 competitions, standings, form, H2H & boxscore)',
      seasonWindow: 'Live / Current',
      lastSuccessAt: null,
      lastErrorAt: null,
      lastErrorReason: null,
    },
    {
      id: 'openfootball',
      name: 'OpenFootball',
      configured: true,
      requiresKey: false,
      baseUrl: 'https://raw.githubusercontent.com/openfootball/football.json',
      role: 'Public-domain schedules & historical results',
      seasonWindow: 'Multi-season JSON',
      lastSuccessAt: meta.openfootball.lastSuccessAt,
      lastErrorAt: meta.openfootball.lastErrorAt,
      lastErrorReason: meta.openfootball.lastErrorReason,
    },
  ]

  return {
    providers,
    checkedAt: new Date().toISOString(),
  }
}

export * from './types'
export * from './canonical'
export { resetCacheForTests } from './cache'
