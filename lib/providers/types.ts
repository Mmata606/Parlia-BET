export type ProviderId = 'openfootball' | 'espn' | 'snapshot'

export type DataFreshness = 'live' | 'stale' | 'demo' | 'unavailable'

export type CanonicalTeam = {
  id: string // canonical: e.g. eng.1:team:arsenal
  externalId: string | null
  name: string
  shortName: string
  code: string | null
  logo: string | null
}

export type CanonicalMatch = {
  id: string // canonical: e.g. eng.1:2025:arsenal-vs-chelsea:2025-10-18
  externalId: string | null
  leagueSlug: string
  season: number
  round: string | null
  date: string // ISO string
  status: 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled'
  home: CanonicalTeam
  away: CanonicalTeam
  homeGoals: number | null
  awayGoals: number | null
  venue: string | null
  provider: ProviderId
  fetchedAt: string
}

export type ProviderResult<T> = {
  data: T
  provider: ProviderId
  freshness: DataFreshness
  updatedAt: string
  cached: boolean
  notice: string
  attemptedProviders: Array<{
    provider: ProviderId
    outcome: 'ok' | 'error' | 'cached'
    reason?: string
  }>
}

export type ProviderHealthItem = {
  id: 'espn' | 'openfootball'
  name: string
  configured: boolean
  requiresKey: boolean
  baseUrl: string
  role: string
  seasonWindow: string
  lastSuccessAt: string | null
  lastErrorAt: string | null
  lastErrorReason: string | null
}
