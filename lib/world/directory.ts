import type {
  CompetitionCategory,
  CompetitionGroupByContinent,
  Continent,
  CoverageSummary,
  WorldCompetition,
} from './types'

// Module 1: World Competition Directory
// Strictly contains competitions verified live against ESPN's public soccer API.
// Coverage reflects real endpoint capabilities (knockout cups without tables are honestly marked 'partial').

const complete = (
  id: string,
  name: string,
  shortName: string,
  continent: Continent,
  country: string,
  countryCode: string,
  category: CompetitionCategory,
  tier = 1,
): WorldCompetition => ({
  id,
  name,
  shortName,
  continent,
  country,
  countryCode,
  category,
  tier,
  hasStandings: true,
  hasMatchStats: true,
  hasHeadToHead: true,
  coverage: 'complete',
  coverageNote: 'Fixtures, results, table, recent form and match summary available via live feed.',
  provider: 'espn',
})

const cupOrPartial = (
  id: string,
  name: string,
  shortName: string,
  continent: Continent,
  country: string,
  countryCode: string,
  category: CompetitionCategory,
  coverageNote: string,
  hasStandings = false,
): WorldCompetition => ({
  id,
  name,
  shortName,
  continent,
  country,
  countryCode,
  category,
  tier: 1,
  hasStandings,
  hasMatchStats: true,
  hasHeadToHead: true,
  coverage: 'partial',
  coverageNote,
  provider: 'espn',
})

export const WORLD_COMPETITIONS: WorldCompetition[] = [
  // INTERNATIONAL
  cupOrPartial('fifa.world', 'FIFA World Cup', 'World Cup', 'International', 'World', 'FIFA', 'International', 'Tournament schedule, results and match summaries when scheduled; no continuous league table.'),
  cupOrPartial('fifa.wwc', "FIFA Women's World Cup", "Women's World Cup", 'International', 'World', 'FIFA', 'International', 'Tournament schedule and match summaries when scheduled; no continuous league table.'),
  cupOrPartial('fifa.friendly', 'International Friendly', 'Friendlies', 'International', 'World', 'FIFA', 'International', 'Scheduled international friendlies and match summaries; no standings table.'),
  cupOrPartial('uefa.nations', 'UEFA Nations League', 'Nations League', 'Europe', 'Europe', 'UEFA', 'International', 'Fixtures, results and match summaries; group tables depend on active stage.', true),
  cupOrPartial('uefa.euro', 'UEFA European Championship', 'UEFA Euro', 'Europe', 'Europe', 'UEFA', 'International', 'Tournament fixtures and summaries when active; no continuous table.'),
  cupOrPartial('conmebol.america', 'Copa América', 'Copa América', 'South America', 'South America', 'CONM', 'International', 'Tournament fixtures and summaries when active; no continuous table.'),
  cupOrPartial('caf.nations', 'Africa Cup of Nations', 'AFCON', 'Africa', 'Africa', 'CAF', 'International', 'Tournament fixtures and summaries when active; no continuous table.'),
  cupOrPartial('concacaf.gold', 'Concacaf Gold Cup', 'Gold Cup', 'North & Central America', 'North America', 'CONC', 'International', 'Tournament fixtures and summaries when active; no continuous table.'),
  cupOrPartial('afc.asian.cup', 'AFC Asian Cup', 'Asian Cup', 'Asia', 'Asia', 'AFC', 'International', 'Tournament fixtures and summaries when active; no continuous table.'),

  // EUROPE — CONTINENTAL
  complete('uefa.champions', 'UEFA Champions League', 'Champions League', 'Europe', 'Europe', 'UEFA', 'Continental', 1),
  complete('uefa.europa', 'UEFA Europa League', 'Europa League', 'Europe', 'Europe', 'UEFA', 'Continental', 1),
  complete('uefa.europa.conf', 'UEFA Conference League', 'Conference League', 'Europe', 'Europe', 'UEFA', 'Continental', 2),

  // EUROPE — ENGLAND
  complete('eng.1', 'English Premier League', 'Premier League', 'Europe', 'England', 'ENG', 'National League', 1),
  complete('eng.2', 'English Championship', 'Championship', 'Europe', 'England', 'ENG', 'Lower Division', 2),
  complete('eng.3', 'English League One', 'League One', 'Europe', 'England', 'ENG', 'Lower Division', 3),
  complete('eng.4', 'English League Two', 'League Two', 'Europe', 'England', 'ENG', 'Lower Division', 4),
  cupOrPartial('eng.fa', 'English FA Cup', 'FA Cup', 'Europe', 'England', 'ENG', 'Domestic Cup', 'Knockout cup — fixtures, results and match summaries available; no league table.'),
  cupOrPartial('eng.league_cup', 'English Carabao Cup', 'Carabao Cup', 'Europe', 'England', 'ENG', 'Domestic Cup', 'Knockout cup — fixtures, results and match summaries available; no league table.'),

  // EUROPE — SPAIN
  complete('esp.1', 'Spanish LALIGA', 'La Liga', 'Europe', 'Spain', 'ESP', 'National League', 1),
  complete('esp.2', 'Spanish LALIGA 2', 'La Liga 2', 'Europe', 'Spain', 'ESP', 'Lower Division', 2),
  cupOrPartial('esp.copa_del_rey', 'Spanish Copa del Rey', 'Copa del Rey', 'Europe', 'Spain', 'ESP', 'Domestic Cup', 'Knockout cup — fixtures, results and match summaries available; no league table.'),

  // EUROPE — ITALY
  complete('ita.1', 'Italian Serie A', 'Serie A', 'Europe', 'Italy', 'ITA', 'National League', 1),
  complete('ita.2', 'Italian Serie B', 'Serie B', 'Europe', 'Italy', 'ITA', 'Lower Division', 2),
  cupOrPartial('ita.coppa_italia', 'Coppa Italia', 'Coppa Italia', 'Europe', 'Italy', 'ITA', 'Domestic Cup', 'Knockout cup — fixtures, results and match summaries available; no league table.'),

  // EUROPE — GERMANY
  complete('ger.1', 'German Bundesliga', 'Bundesliga', 'Europe', 'Germany', 'GER', 'National League', 1),
  complete('ger.2', 'German 2. Bundesliga', '2. Bundesliga', 'Europe', 'Germany', 'GER', 'Lower Division', 2),
  cupOrPartial('ger.dfb_pokal', 'German DFB-Pokal', 'DFB-Pokal', 'Europe', 'Germany', 'GER', 'Domestic Cup', 'Knockout cup — fixtures, results and match summaries available; no league table.'),

  // EUROPE — FRANCE
  complete('fra.1', 'French Ligue 1', 'Ligue 1', 'Europe', 'France', 'FRA', 'National League', 1),
  complete('fra.2', 'French Ligue 2', 'Ligue 2', 'Europe', 'France', 'FRA', 'Lower Division', 2),
  cupOrPartial('fra.coupe_de_france', 'Coupe de France', 'Coupe de France', 'Europe', 'France', 'FRA', 'Domestic Cup', 'Knockout cup — fixtures, results and match summaries available; no league table.'),

  // EUROPE — OTHER NATIONAL LEAGUES
  complete('por.1', 'Portuguese Primeira Liga', 'Primeira Liga', 'Europe', 'Portugal', 'POR', 'National League', 1),
  complete('ned.1', 'Dutch Eredivisie', 'Eredivisie', 'Europe', 'Netherlands', 'NED', 'National League', 1),
  complete('bel.1', 'Belgian Pro League', 'Pro League', 'Europe', 'Belgium', 'BEL', 'National League', 1),
  complete('sco.1', 'Scottish Premiership', 'Scottish Prem', 'Europe', 'Scotland', 'SCO', 'National League', 1),
  complete('tur.1', 'Turkish Süper Lig', 'Süper Lig', 'Europe', 'Turkey', 'TUR', 'National League', 1),
  complete('gre.1', 'Greek Super League', 'Super League Greece', 'Europe', 'Greece', 'GRE', 'National League', 1),
  complete('rus.1', 'Russian Premier League', 'Russian PL', 'Europe', 'Russia', 'RUS', 'National League', 1),
  complete('aut.1', 'Austrian Bundesliga', 'Austrian Bundesliga', 'Europe', 'Austria', 'AUT', 'National League', 1),
  complete('sui.1', 'Swiss Super League', 'Swiss Super League', 'Europe', 'Switzerland', 'SUI', 'National League', 1),
  complete('den.1', 'Danish Superliga', 'Superliga', 'Europe', 'Denmark', 'DEN', 'National League', 1),
  complete('nor.1', 'Norwegian Eliteserien', 'Eliteserien', 'Europe', 'Norway', 'NOR', 'National League', 1),
  complete('swe.1', 'Swedish Allsvenskan', 'Allsvenskan', 'Europe', 'Sweden', 'SWE', 'National League', 1),

  // SOUTH AMERICA
  cupOrPartial('conmebol.libertadores', 'CONMEBOL Libertadores', 'Libertadores', 'South America', 'South America', 'CONM', 'Continental', 'Continental competition — fixtures, results and summaries; group tables depend on active stage.', true),
  cupOrPartial('conmebol.sudamericana', 'CONMEBOL Sudamericana', 'Sudamericana', 'South America', 'South America', 'CONM', 'Continental', 'Continental competition — fixtures, results and summaries; group tables depend on active stage.', true),
  complete('bra.1', 'Brazilian Serie A', 'Brasileirão A', 'South America', 'Brazil', 'BRA', 'National League', 1),
  complete('bra.2', 'Brazilian Serie B', 'Brasileirão B', 'South America', 'Brazil', 'BRA', 'Lower Division', 2),
  complete('arg.1', 'Argentine Liga Profesional', 'Liga Profesional', 'South America', 'Argentina', 'ARG', 'National League', 1),
  complete('col.1', 'Colombian Primera A', 'Primera A', 'South America', 'Colombia', 'COL', 'National League', 1),
  complete('chi.1', 'Chilean Primera División', 'Primera División', 'South America', 'Chile', 'CHI', 'National League', 1),
  complete('per.1', 'Peruvian Liga 1', 'Liga 1 Peru', 'South America', 'Peru', 'PER', 'National League', 1),
  complete('uru.1', 'Liga AUF Uruguaya', 'Liga Uruguaya', 'South America', 'Uruguay', 'URU', 'National League', 1),
  complete('ecu.1', 'LigaPro Ecuador', 'LigaPro Ecuador', 'South America', 'Ecuador', 'ECU', 'National League', 1),

  // NORTH & CENTRAL AMERICA
  cupOrPartial('concacaf.champions', 'Concacaf Champions Cup', 'Champions Cup', 'North & Central America', 'North America', 'CONC', 'Continental', 'Knockout continental cup — fixtures and summaries available; no league table.'),
  complete('usa.1', 'Major League Soccer', 'MLS', 'North & Central America', 'United States', 'USA', 'National League', 1),
  complete('mex.1', 'Mexican Liga BBVA MX', 'Liga MX', 'North & Central America', 'Mexico', 'MEX', 'National League', 1),

  // AFRICA
  cupOrPartial('caf.champions', 'CAF Champions League', 'CAF Champions League', 'Africa', 'Africa', 'CAF', 'Continental', 'Continental competition — fixtures and summaries available; group tables depend on active stage.', true),
  complete('rsa.1', 'South African Premiership', 'Betway Premiership', 'Africa', 'South Africa', 'RSA', 'National League', 1),
  complete('nga.1', 'Nigerian Professional League', 'NPFL', 'Africa', 'Nigeria', 'NGA', 'National League', 1),

  // ASIA & OCEANIA
  cupOrPartial('afc.champions', 'AFC Champions League Elite', 'AFC Champions Elite', 'Asia', 'Asia', 'AFC', 'Continental', 'Continental competition — fixtures and summaries available; group tables depend on active stage.', true),
  complete('jpn.1', 'Japanese J1 League', 'J1 League', 'Asia', 'Japan', 'JPN', 'National League', 1),
  complete('ind.1', 'Indian Super League', 'Indian Super League', 'Asia', 'India', 'IND', 'National League', 1),
  complete('chn.1', 'Chinese Super League', 'Chinese Super League', 'Asia', 'China', 'CHN', 'National League', 1),
  complete('ksa.1', 'Saudi Pro League', 'Saudi Pro League', 'Asia', 'Saudi Arabia', 'KSA', 'National League', 1),
  complete('aus.1', 'Australian A-League Men', 'A-League Men', 'Oceania', 'Australia', 'AUS', 'National League', 1),
]

export const WORLD_COMPETITION_BY_ID: Record<string, WorldCompetition> = Object.fromEntries(
  WORLD_COMPETITIONS.map((c) => [c.id, c]),
)

export const CONTINENT_ORDER: Continent[] = [
  'International',
  'Europe',
  'South America',
  'North & Central America',
  'Africa',
  'Asia',
  'Oceania',
]

export function getWorldCompetition(id: string): WorldCompetition | null {
  return WORLD_COMPETITION_BY_ID[id] ?? null
}

export function listContinents(): Continent[] {
  const present = new Set(WORLD_COMPETITIONS.map((c) => c.continent))
  return CONTINENT_ORDER.filter((c) => present.has(c))
}

export function listCountries(continent?: string): string[] {
  const filtered = continent
    ? WORLD_COMPETITIONS.filter((c) => c.continent.toLowerCase() === continent.toLowerCase())
    : WORLD_COMPETITIONS
  return [...new Set(filtered.map((c) => c.country))].sort((a, b) => a.localeCompare(b))
}

export function listCategories(): CompetitionCategory[] {
  return ['International', 'Continental', 'National League', 'Lower Division', 'Domestic Cup']
}

export function filterCompetitions(options: {
  query?: string
  continent?: string
  country?: string
  category?: string
  alphabetical?: boolean
}): WorldCompetition[] {
  const q = options.query?.trim().toLowerCase() ?? ''
  const cont = options.continent?.trim().toLowerCase() ?? ''
  const ctry = options.country?.trim().toLowerCase() ?? ''
  const cat = options.category?.trim().toLowerCase() ?? ''

  const results = WORLD_COMPETITIONS.filter((comp) => {
    if (cont && cont !== 'all' && comp.continent.toLowerCase() !== cont) return false
    if (ctry && ctry !== 'all' && comp.country.toLowerCase() !== ctry) return false
    if (cat && cat !== 'all' && comp.category.toLowerCase() !== cat) return false
    if (q) {
      const hay = `${comp.name} ${comp.shortName} ${comp.country} ${comp.continent} ${comp.category} ${comp.id}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  if (options.alphabetical) {
    return [...results].sort((a, b) => a.name.localeCompare(b.name))
  }

  return results
}

export function groupCompetitionsByHierarchy(
  competitions: WorldCompetition[],
): CompetitionGroupByContinent[] {
  const continentMap = new Map<Continent, Map<string, WorldCompetition[]>>()

  for (const comp of competitions) {
    if (!continentMap.has(comp.continent)) {
      continentMap.set(comp.continent, new Map())
    }
    const countryMap = continentMap.get(comp.continent)!
    if (!countryMap.has(comp.country)) {
      countryMap.set(comp.country, [])
    }
    countryMap.get(comp.country)!.push(comp)
  }

  return CONTINENT_ORDER.filter((cont) => continentMap.has(cont)).map((continent) => {
    const countryMap = continentMap.get(continent)!
    const countries = [...countryMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([country, comps]) => ({
        country,
        countryCode: comps[0]?.countryCode ?? '',
        competitions: [...comps].sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name)),
      }))
    return {
      continent,
      countries,
      totalCompetitions: countries.reduce((sum, c) => sum + c.competitions.length, 0),
    }
  })
}

export function getCoverageSummary(): CoverageSummary {
  const completeCount = WORLD_COMPETITIONS.filter((c) => c.coverage === 'complete').length
  const partialCount = WORLD_COMPETITIONS.filter((c) => c.coverage === 'partial').length
  const unavailableCount = WORLD_COMPETITIONS.filter((c) => c.coverage === 'unavailable').length
  return {
    total: WORLD_COMPETITIONS.length,
    complete: completeCount,
    partial: partialCount,
    unavailable: unavailableCount,
    continents: listContinents().length,
    countries: listCountries().length,
    updatedAt: new Date().toISOString(),
    sourceNote:
      'Live coverage reflects verified public-feed competitions only. Complete = fixtures, results, standings and match summaries. Partial = knockout/tournament competitions without continuous league tables.',
  }
}
