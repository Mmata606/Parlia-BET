export type LeagueProviderMap = {
  slug: string
  name: string
  openFootballFile: string
}

/**
 * Canonical league slugs mapped to public-domain OpenFootball JSON schedules.
 * All sources require zero API keys.
 */
export const LEAGUE_PROVIDER_MAP: Record<string, LeagueProviderMap> = {
  'eng.1': {
    slug: 'eng.1',
    name: 'English Premier League',
    openFootballFile: 'en.1.json',
  },
  'eng.2': {
    slug: 'eng.2',
    name: 'English Championship',
    openFootballFile: 'en.2.json',
  },
  'esp.1': {
    slug: 'esp.1',
    name: 'Spanish La Liga',
    openFootballFile: 'es.1.json',
  },
  'ita.1': {
    slug: 'ita.1',
    name: 'Italian Serie A',
    openFootballFile: 'it.1.json',
  },
  'ger.1': {
    slug: 'ger.1',
    name: 'German Bundesliga',
    openFootballFile: 'de.1.json',
  },
  'fra.1': {
    slug: 'fra.1',
    name: 'French Ligue 1',
    openFootballFile: 'fr.1.json',
  },
  'por.1': {
    slug: 'por.1',
    name: 'Portuguese Primeira Liga',
    openFootballFile: 'pt.1.json',
  },
  'ned.1': {
    slug: 'ned.1',
    name: 'Dutch Eredivisie',
    openFootballFile: 'nl.1.json',
  },
  'bra.1': {
    slug: 'bra.1',
    name: 'Brazilian Serie A',
    openFootballFile: 'br.1.json',
  },
  'uefa.champions': {
    slug: 'uefa.champions',
    name: 'UEFA Champions League',
    openFootballFile: 'cl.json',
  },
  'conmebol.libertadores': {
    slug: 'conmebol.libertadores',
    name: 'CONMEBOL Libertadores',
    openFootballFile: 'cl.json',
  },
  'uefa.euro': {
    slug: 'uefa.euro',
    name: 'UEFA European Championship',
    openFootballFile: 'euro.json',
  },
  'fifa.world': {
    slug: 'fifa.world',
    name: 'FIFA World Cup',
    openFootballFile: 'worldcup.json',
  },
}

const TEAM_ALIASES: Record<string, string> = {
  'man united': 'manchester united',
  'man utd': 'manchester united',
  'manchester utd': 'manchester united',
  'man city': 'manchester city',
  spurs: 'tottenham hotspur',
  tottenham: 'tottenham hotspur',
  wolves: 'wolverhampton wanderers',
  wolverhampton: 'wolverhampton wanderers',
  'nottm forest': 'nottingham forest',
  "nott'm forest": 'nottingham forest',
  brighton: 'brighton hove albion',
  'brighton & hove albion': 'brighton hove albion',
  'west ham': 'west ham united',
  newcastle: 'newcastle united',
  leicester: 'leicester city',
  ipswich: 'ipswich town',
  'afc bournemouth': 'bournemouth',
  'fc barcelona': 'barcelona',
  'real madrid cf': 'real madrid',
  'atletico madrid': 'atletico de madrid',
  'club atletico de madrid': 'atletico de madrid',
  inter: 'inter milan',
  'fc internazionale milano': 'inter milan',
  'internazionale milano': 'inter milan',
  internazionale: 'inter milan',
  'ac milan': 'milan',
  'bayern munchen': 'bayern munich',
  'fc bayern munchen': 'bayern munich',
  psg: 'paris saint germain',
  'paris saint-germain': 'paris saint germain',
}

export function normalizeTeamSlug(rawName: string): string {
  const cleaned = rawName
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/\b(fc|cf|sc|ac|as|afc|ssc|rc|rcd|cd|ud|sd|fk|sv|vfl|vfb|tsg|rb|bv|bvb|fsv|bsc|sl|gd|fk)\b/g, ' ')
    .replace(/['-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  const aliased = TEAM_ALIASES[cleaned] ?? cleaned
  return aliased.replace(/\s+/g, '-').replace(/^-+|-+$/g, '') || 'unknown-team'
}

export function canonicalTeamId(leagueSlug: string, teamName: string): string {
  return `${leagueSlug}:team:${normalizeTeamSlug(teamName)}`
}

export function canonicalMatchId(
  leagueSlug: string,
  season: number,
  homeName: string,
  awayName: string,
  dateIso: string,
): string {
  const day = dateIso.slice(0, 10)
  return `${leagueSlug}:${season}:${normalizeTeamSlug(homeName)}-vs-${normalizeTeamSlug(awayName)}:${day}`
}

export function seasonLabelOpenFootball(seasonStartYear: number): string {
  const next = String(seasonStartYear + 1).slice(-2)
  return `${seasonStartYear}-${next}`
}
