export type PlayerImageSource =
  | 'thesportsdb'
  | 'wikimedia'
  | 'espn'
  | 'none'

export type VerifiedPlayerImage = {
  url: string | null
  source: PlayerImageSource
  kind: 'cutout' | 'portrait' | 'headshot' | 'none'
  verified: boolean
  attribution: string
  license: string
  fetchedAt: string
}

export type PlayerExternalIds = {
  espnId: string | null
  wikidataId: string | null
  theSportsDbId: string | null
  transfermarktSlug: string | null
}

export type PlayerCareerEntry = {
  club: string
  years: string
  isLoan?: boolean
}

export type PlayerSeasonStats = {
  appearances: number
  goals: number
  assists: number
  shots: number
  shotsOnTarget: number
  saves: number
  goalsConceded: number
  yellowCards: number
  redCards: number
  rating: number | null
}

export type PlayerSummary = {
  id: string // canonical slug e.g. bukayo-saka
  espnId: string | null
  name: string
  shortName: string
  leagueSlug: string
  leagueName: string
  region: 'international' | 'south-africa'
  clubId: string
  clubName: string
  clubLogo: string
  positionCode: string
  positionName: string
  group: 'GK' | 'DEF' | 'MID' | 'FWD'
  jersey: string
  nationality: string
  countryCode: string | null
  age: number | null
  heightCm: number | null
  preferredFoot: string | null
  injuryStatus: string | null
  stats: PlayerSeasonStats
  image: VerifiedPlayerImage
  externalIds: PlayerExternalIds
}

export type PlayerProfile = PlayerSummary & {
  dateOfBirth: string | null
  birthPlace: string | null
  description: string | null
  careerHistory: PlayerCareerEntry[]
  transferNote: string
}

export type CoachProfile = {
  id: string
  name: string
  clubName: string
  leagueSlug: string
  nationality: string | null
  image: VerifiedPlayerImage
  wikidataId: string | null
}

export type ImageProviderStatus = {
  id: PlayerImageSource | 'api-football'
  name: string
  status: 'active' | 'data-only' | 'removed'
  requiresKey: boolean
  notes: string
}

export type PlayerCoverageStats = {
  total: number
  withVerifiedPhoto: number
  coveragePct: number
  internationalTotal: number
  internationalWithPhoto: number
  southAfricaTotal: number
  southAfricaWithPhoto: number
  bySource: Record<PlayerImageSource, number>
}
