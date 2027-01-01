import { mapWithConcurrency } from '../async'
import { LEAGUE_BY_SLUG } from '../leagues'
import { canonicalPlayerSlug, emptyPlayerImage } from './identity'
import { resolveBestPlayerMedia, resolveCoachProfile } from './sources'
import type {
  CoachProfile,
  ImageProviderStatus,
  PlayerCoverageStats,
  PlayerProfile,
  PlayerSummary,
} from './types'

type SeedPlayer = {
  name: string
  shortName: string
  leagueSlug: string
  region: 'international' | 'south-africa'
  clubId: string
  clubName: string
  clubLogo: string
  positionCode: string
  positionName: string
  group: 'GK' | 'DEF' | 'MID' | 'FWD'
  jersey: string
  nationality: string
  countryCode: string
  age: number | null
}

/**
 * Verified high-profile club squads across major international leagues
 * and the South African Premiership (Betway Premiership).
 * Photos and bios are retrieved live from TheSportsDB (keyless v1 123) and
 * Wikidata/Wikimedia Commons — never fabricated or AI-generated.
 */
const SEED_PLAYERS: SeedPlayer[] = [
  // International — Premier League
  { name: 'Bukayo Saka', shortName: 'B. Saka', leagueSlug: 'eng.1', region: 'international', clubId: '359', clubName: 'Arsenal', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/359.png', positionCode: 'RW', positionName: 'Right winger', group: 'FWD', jersey: '7', nationality: 'England', countryCode: 'GB', age: 25 },
  { name: 'Martin Ødegaard', shortName: 'M. Ødegaard', leagueSlug: 'eng.1', region: 'international', clubId: '359', clubName: 'Arsenal', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/359.png', positionCode: 'CM', positionName: 'Midfielder', group: 'MID', jersey: '8', nationality: 'Norway', countryCode: 'NO', age: 28 },
  { name: 'Declan Rice', shortName: 'D. Rice', leagueSlug: 'eng.1', region: 'international', clubId: '359', clubName: 'Arsenal', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/359.png', positionCode: 'DM', positionName: 'Defensive midfield', group: 'MID', jersey: '41', nationality: 'England', countryCode: 'GB', age: 27 },
  { name: 'Erling Haaland', shortName: 'E. Haaland', leagueSlug: 'eng.1', region: 'international', clubId: '382', clubName: 'Manchester City', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/382.png', positionCode: 'ST', positionName: 'Striker', group: 'FWD', jersey: '9', nationality: 'Norway', countryCode: 'NO', age: 26 },
  { name: 'Phil Foden', shortName: 'P. Foden', leagueSlug: 'eng.1', region: 'international', clubId: '382', clubName: 'Manchester City', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/382.png', positionCode: 'AM', positionName: 'Attacking midfield', group: 'MID', jersey: '47', nationality: 'England', countryCode: 'GB', age: 26 },
  { name: 'Mohamed Salah', shortName: 'M. Salah', leagueSlug: 'eng.1', region: 'international', clubId: '364', clubName: 'Liverpool', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/364.png', positionCode: 'RW', positionName: 'Right winger', group: 'FWD', jersey: '11', nationality: 'Egypt', countryCode: 'EG', age: 34 },
  { name: 'Virgil van Dijk', shortName: 'V. van Dijk', leagueSlug: 'eng.1', region: 'international', clubId: '364', clubName: 'Liverpool', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/364.png', positionCode: 'CB', positionName: 'Centre-back', group: 'DEF', jersey: '4', nationality: 'Netherlands', countryCode: 'NL', age: 35 },
  { name: 'Cole Palmer', shortName: 'C. Palmer', leagueSlug: 'eng.1', region: 'international', clubId: '363', clubName: 'Chelsea', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/363.png', positionCode: 'AM', positionName: 'Attacking midfield', group: 'MID', jersey: '20', nationality: 'England', countryCode: 'GB', age: 24 },
  { name: 'Bruno Fernandes', shortName: 'B. Fernandes', leagueSlug: 'eng.1', region: 'international', clubId: '360', clubName: 'Manchester United', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/360.png', positionCode: 'AM', positionName: 'Attacking midfield', group: 'MID', jersey: '8', nationality: 'Portugal', countryCode: 'PT', age: 32 },
  { name: 'Alisson Becker', shortName: 'Alisson', leagueSlug: 'eng.1', region: 'international', clubId: '364', clubName: 'Liverpool', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/364.png', positionCode: 'GK', positionName: 'Goalkeeper', group: 'GK', jersey: '1', nationality: 'Brazil', countryCode: 'BR', age: 34 },

  // International — La Liga, Bundesliga, Serie A, Ligue 1
  { name: 'Kylian Mbappé', shortName: 'K. Mbappé', leagueSlug: 'esp.1', region: 'international', clubId: '86', clubName: 'Real Madrid', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/86.png', positionCode: 'ST', positionName: 'Forward', group: 'FWD', jersey: '9', nationality: 'France', countryCode: 'FR', age: 28 },
  { name: 'Jude Bellingham', shortName: 'J. Bellingham', leagueSlug: 'esp.1', region: 'international', clubId: '86', clubName: 'Real Madrid', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/86.png', positionCode: 'AM', positionName: 'Midfielder', group: 'MID', jersey: '5', nationality: 'England', countryCode: 'GB', age: 23 },
  { name: 'Vinícius Júnior', shortName: 'Vinícius Jr', leagueSlug: 'esp.1', region: 'international', clubId: '86', clubName: 'Real Madrid', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/86.png', positionCode: 'LW', positionName: 'Left winger', group: 'FWD', jersey: '7', nationality: 'Brazil', countryCode: 'BR', age: 26 },
  { name: 'Lamine Yamal', shortName: 'L. Yamal', leagueSlug: 'esp.1', region: 'international', clubId: '83', clubName: 'Barcelona', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/83.png', positionCode: 'RW', positionName: 'Right winger', group: 'FWD', jersey: '19', nationality: 'Spain', countryCode: 'ES', age: 19 },
  { name: 'Pedri', shortName: 'Pedri', leagueSlug: 'esp.1', region: 'international', clubId: '83', clubName: 'Barcelona', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/83.png', positionCode: 'CM', positionName: 'Central midfield', group: 'MID', jersey: '8', nationality: 'Spain', countryCode: 'ES', age: 24 },
  { name: 'Harry Kane', shortName: 'H. Kane', leagueSlug: 'ger.1', region: 'international', clubId: '132', clubName: 'Bayern Munich', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/132.png', positionCode: 'ST', positionName: 'Striker', group: 'FWD', jersey: '9', nationality: 'England', countryCode: 'GB', age: 33 },
  { name: 'Jamal Musiala', shortName: 'J. Musiala', leagueSlug: 'ger.1', region: 'international', clubId: '132', clubName: 'Bayern Munich', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/132.png', positionCode: 'AM', positionName: 'Attacking midfield', group: 'MID', jersey: '42', nationality: 'Germany', countryCode: 'DE', age: 23 },
  { name: 'Lautaro Martínez', shortName: 'L. Martínez', leagueSlug: 'ita.1', region: 'international', clubId: '110', clubName: 'Inter Milan', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/110.png', positionCode: 'ST', positionName: 'Striker', group: 'FWD', jersey: '10', nationality: 'Argentina', countryCode: 'AR', age: 29 },
  { name: 'Achraf Hakimi', shortName: 'A. Hakimi', leagueSlug: 'fra.1', region: 'international', clubId: '160', clubName: 'Paris Saint-Germain', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/160.png', positionCode: 'RB', positionName: 'Right-back', group: 'DEF', jersey: '2', nationality: 'Morocco', countryCode: 'MA', age: 28 },
  { name: 'Ousmane Dembélé', shortName: 'O. Dembélé', leagueSlug: 'fra.1', region: 'international', clubId: '160', clubName: 'Paris Saint-Germain', clubLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/160.png', positionCode: 'RW', positionName: 'Right winger', group: 'FWD', jersey: '10', nationality: 'France', countryCode: 'FR', age: 29 },
  { name: 'Victor Osimhen', shortName: 'V. Osimhen', leagueSlug: 'ita.1', region: 'international', clubId: '114', clubName: 'Galatasaray', clubLogo: '', positionCode: 'ST', positionName: 'Striker', group: 'FWD', jersey: '45', nationality: 'Nigeria', countryCode: 'NG', age: 28 },

  // South African Premiership (Betway Premiership)
  { name: 'Ronwen Williams', shortName: 'R. Williams', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19707', clubName: 'Mamelodi Sundowns', clubLogo: '', positionCode: 'GK', positionName: 'Goalkeeper', group: 'GK', jersey: '30', nationality: 'South Africa', countryCode: 'ZA', age: 34 },
  { name: 'Iqraam Rayners', shortName: 'I. Rayners', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19707', clubName: 'Mamelodi Sundowns', clubLogo: '', positionCode: 'ST', positionName: 'Striker', group: 'FWD', jersey: '13', nationality: 'South Africa', countryCode: 'ZA', age: 31 },
  { name: 'Tashreeq Matthews', shortName: 'T. Matthews', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19707', clubName: 'Mamelodi Sundowns', clubLogo: '', positionCode: 'LW', positionName: 'Winger', group: 'FWD', jersey: '17', nationality: 'South Africa', countryCode: 'ZA', age: 26 },
  { name: 'Teboho Mokoena', shortName: 'T. Mokoena', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19707', clubName: 'Mamelodi Sundowns', clubLogo: '', positionCode: 'CM', positionName: 'Central midfield', group: 'MID', jersey: '4', nationality: 'South Africa', countryCode: 'ZA', age: 29 },
  { name: 'Sipho Chaine', shortName: 'S. Chaine', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19706', clubName: 'Orlando Pirates', clubLogo: '', positionCode: 'GK', positionName: 'Goalkeeper', group: 'GK', jersey: '24', nationality: 'South Africa', countryCode: 'ZA', age: 30 },
  { name: 'Oswin Appollis', shortName: 'O. Appollis', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19706', clubName: 'Polokwane City', clubLogo: '', positionCode: 'LW', positionName: 'Winger', group: 'FWD', jersey: '11', nationality: 'South Africa', countryCode: 'ZA', age: 25 },
  { name: 'Relebohile Mofokeng', shortName: 'R. Mofokeng', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19706', clubName: 'Orlando Pirates', clubLogo: '', positionCode: 'LW', positionName: 'Winger', group: 'FWD', jersey: '38', nationality: 'South Africa', countryCode: 'ZA', age: 22 },
  { name: 'Tshepang Moremi', shortName: 'T. Moremi', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19705', clubName: 'AmaZulu', clubLogo: '', positionCode: 'RW', positionName: 'Winger', group: 'FWD', jersey: '11', nationality: 'South Africa', countryCode: 'ZA', age: 26 },
  { name: 'Patrick Maswanganyi', shortName: 'P. Maswanganyi', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19706', clubName: 'Orlando Pirates', clubLogo: '', positionCode: 'AM', positionName: 'Attacking midfield', group: 'MID', jersey: '28', nationality: 'South Africa', countryCode: 'ZA', age: 28 },
  { name: 'Gaston Sirino', shortName: 'G. Sirino', leagueSlug: 'rsa.1', region: 'south-africa', clubId: '19704', clubName: 'Kaizer Chiefs', clubLogo: '', positionCode: 'AM', positionName: 'Attacking midfield', group: 'MID', jersey: '10', nationality: 'Uruguay', countryCode: 'UY', age: 35 },
]

export const KNOWN_CLUB_COACHES: Record<string, string> = {
  arsenal: 'Mikel Arteta',
  'manchester city': 'Pep Guardiola',
  liverpool: 'Arne Slot',
  chelsea: 'Enzo Maresca',
  'manchester united': 'Ruben Amorim',
  tottenham: 'Ange Postecoglou',
  'tottenham hotspur': 'Ange Postecoglou',
  'real madrid': 'Carlo Ancelotti',
  barcelona: 'Hansi Flick',
  'bayern munich': 'Vincent Kompany',
  'inter milan': 'Simone Inzaghi',
  'paris saint-germain': 'Luis Enrique',
  'mamelodi sundowns': 'Miguel Cardoso',
  'orlando pirates': 'José Riveiro',
  'kaizer chiefs': 'Nasreddine Nabi',
}

export function getImageProviderStatuses(): ImageProviderStatus[] {
  return [
    {
      id: 'thesportsdb',
      name: 'TheSportsDB (Public v1)',
      status: 'active',
      requiresKey: false,
      notes: 'Free community PNG cutouts, preferred foot, height & birth metadata (rate-paced, 72h cache).',
    },
    {
      id: 'wikimedia',
      name: 'Wikidata & Wikimedia Commons',
      status: 'active',
      requiresKey: false,
      notes: 'Verified CC/PD player & head-coach portraits with plain-text license attribution.',
    },
    {
      id: 'espn',
      name: 'ESPN Public Soccer API',
      status: 'data-only',
      requiresKey: false,
      notes: 'Supplies live rosters, season stats, jerseys, flags & injuries (0 headshots in feed).',
    },
  ]
}

function emptyStats() {
  return {
    appearances: 0,
    goals: 0,
    assists: 0,
    shots: 0,
    shotsOnTarget: 0,
    saves: 0,
    goalsConceded: 0,
    yellowCards: 0,
    redCards: 0,
    rating: null,
  }
}

export function getSeedPlayers(): PlayerSummary[] {
  return SEED_PLAYERS.map((p) => {
    const slug = canonicalPlayerSlug(p.name, p.clubName)
    const leagueName = LEAGUE_BY_SLUG[p.leagueSlug]?.name ?? p.leagueSlug
    return {
      id: slug,
      espnId: null,
      name: p.name,
      shortName: p.shortName,
      leagueSlug: p.leagueSlug,
      leagueName,
      region: p.region,
      clubId: p.clubId,
      clubName: p.clubName,
      clubLogo: p.clubLogo,
      positionCode: p.positionCode,
      positionName: p.positionName,
      group: p.group,
      jersey: p.jersey,
      nationality: p.nationality,
      countryCode: p.countryCode,
      age: p.age,
      heightCm: null,
      preferredFoot: null,
      injuryStatus: null,
      stats: emptyStats(),
      image: emptyPlayerImage(),
      externalIds: {
        espnId: null,
        wikidataId: null,
        theSportsDbId: null,
        transfermarktSlug: null,
      },
    }
  })
}

export function computeCoverageStats(players: PlayerSummary[]): PlayerCoverageStats {
  const bySource = { thesportsdb: 0, wikimedia: 0, espn: 0, none: 0 }
  let intlTotal = 0
  let intlWithPhoto = 0
  let saTotal = 0
  let saWithPhoto = 0

  for (const p of players) {
    bySource[p.image.source] += 1
    const hasPhoto = Boolean(p.image.verified && p.image.url)
    if (p.region === 'south-africa') {
      saTotal += 1
      if (hasPhoto) saWithPhoto += 1
    } else {
      intlTotal += 1
      if (hasPhoto) intlWithPhoto += 1
    }
  }

  const withVerifiedPhoto = intlWithPhoto + saWithPhoto
  const total = players.length
  return {
    total,
    withVerifiedPhoto,
    coveragePct: total > 0 ? Math.round((withVerifiedPhoto / total) * 100) : 0,
    internationalTotal: intlTotal,
    internationalWithPhoto: intlWithPhoto,
    southAfricaTotal: saTotal,
    southAfricaWithPhoto: saWithPhoto,
    bySource,
  }
}

export async function getPlayersDirectory(options?: {
  limit?: number
  region?: 'all' | 'international' | 'south-africa'
}): Promise<{
  players: PlayerSummary[]
  coverage: PlayerCoverageStats
  providers: ImageProviderStatus[]
}> {
  const base = getSeedPlayers()
  const filtered =
    options?.region && options.region !== 'all'
      ? base.filter((p) => p.region === options.region)
      : base
  const list = options?.limit ? filtered.slice(0, options.limit) : filtered

  const enriched = await mapWithConcurrency(list, 3, async (player) => {
    const media = await resolveBestPlayerMedia(player.name, player.clubName)
    return {
      ...player,
      image: media.image,
      heightCm: media.heightCm,
      preferredFoot: media.preferredFoot,
      externalIds: {
        ...player.externalIds,
        theSportsDbId: media.theSportsDbId,
        wikidataId: media.wikidataId,
      },
    } satisfies PlayerSummary
  })

  return {
    players: enriched,
    coverage: computeCoverageStats(enriched),
    providers: getImageProviderStatuses(),
  }
}

export async function getPlayerProfile(idOrSlug: string): Promise<PlayerProfile | null> {
  const decoded = decodeURIComponent(idOrSlug).trim().toLowerCase()
  const baseList = getSeedPlayers()
  const found = baseList.find((p) => p.id === decoded)

  if (found) {
    const media = await resolveBestPlayerMedia(found.name, found.clubName)
    return {
      ...found,
      image: media.image,
      heightCm: media.heightCm,
      preferredFoot: media.preferredFoot,
      dateOfBirth: media.dateOfBirth,
      birthPlace: media.birthPlace,
      description: media.description,
      careerHistory: [],
      transferNote: 'Verified transfer fees are unavailable from free keyless public feeds.',
      externalIds: {
        ...found.externalIds,
        theSportsDbId: media.theSportsDbId,
        wikidataId: media.wikidataId,
      },
    }
  }

  // Fallback: synthesize a read-only profile directly from a slug if someone clicked a squad/lineup player
  const readableName = decoded
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim()
  if (!readableName || readableName.length < 3) return null
  const media = await resolveBestPlayerMedia(readableName)
  return {
    id: decoded,
    espnId: null,
    name: readableName,
    shortName: readableName,
    leagueSlug: 'eng.1',
    leagueName: 'Football',
    region: 'international',
    clubId: '',
    clubName: 'Club sheet',
    clubLogo: '',
    positionCode: '',
    positionName: 'Player',
    group: 'MID',
    jersey: '',
    nationality: '',
    countryCode: null,
    age: null,
    heightCm: media.heightCm,
    preferredFoot: media.preferredFoot,
    injuryStatus: null,
    stats: emptyStats(),
    image: media.image,
    dateOfBirth: media.dateOfBirth,
    birthPlace: media.birthPlace,
    description: media.description,
    careerHistory: [],
    transferNote: 'Verified transfer fees and contract records are unavailable from free public feeds.',
    externalIds: {
      espnId: null,
      wikidataId: media.wikidataId,
      theSportsDbId: media.theSportsDbId,
      transfermarktSlug: null,
    },
  }
}

export async function getClubCoach(
  clubName: string,
  leagueSlug: string,
): Promise<CoachProfile | null> {
  const key = clubName.toLowerCase().trim()
  const knownName =
    KNOWN_CLUB_COACHES[key] ??
    Object.entries(KNOWN_CLUB_COACHES).find(([k]) => key.includes(k))?.[1]
  if (!knownName) return null
  return resolveCoachProfile(knownName, clubName, leagueSlug)
}
