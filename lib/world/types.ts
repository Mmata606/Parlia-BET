export type Continent =
  | 'International'
  | 'Europe'
  | 'South America'
  | 'North & Central America'
  | 'Africa'
  | 'Asia'
  | 'Oceania'

export type CompetitionCategory =
  | 'International'
  | 'Continental'
  | 'National League'
  | 'Lower Division'
  | 'Domestic Cup'

export type DataCoverage = 'complete' | 'partial' | 'unavailable'

export type FixtureWindow = 'today' | 'tomorrow' | 'upcoming' | 'completed'

export type WorldCompetition = {
  id: string // canonical ESPN league slug (allowlisted)
  name: string
  shortName: string
  continent: Continent
  country: string
  countryCode: string
  category: CompetitionCategory
  tier: number // 1 = top flight/major, 2+ = lower division
  hasStandings: boolean
  hasMatchStats: boolean
  hasHeadToHead: boolean
  coverage: DataCoverage
  coverageNote: string
  provider: 'espn'
}

export type CompetitionGroupByCountry = {
  country: string
  countryCode: string
  competitions: WorldCompetition[]
}

export type CompetitionGroupByContinent = {
  continent: Continent
  countries: CompetitionGroupByCountry[]
  totalCompetitions: number
}

export type CoverageSummary = {
  total: number
  complete: number
  partial: number
  unavailable: number
  continents: number
  countries: number
  updatedAt: string
  sourceNote: string
}

export type WorldTeamRef = {
  id: string
  name: string
  shortName: string
  abbreviation: string
  logo: string
  form: string
  record: string | null
}

export type WorldFixture = {
  id: string // `${competitionId}-${eventId}`
  eventId: string
  competitionId: string
  competitionName: string
  competitionShortName: string
  continent: Continent
  country: string
  category: CompetitionCategory
  round: string | null
  date: string // ISO UTC
  dateKey: string // YYYY-MM-DD in SAST
  kickoffLabel: string
  status: 'pre' | 'in' | 'post'
  statusDetail: string
  venue: string | null
  city: string | null
  home: WorldTeamRef
  away: WorldTeamRef
  homeScore: number | null
  awayScore: number | null
}

export type MatchdayGroup = {
  key: string
  label: string
  fixtures: WorldFixture[]
}

export type WorldStandingRow = {
  rank: number
  teamId: string
  teamName: string
  shortName: string
  abbreviation: string
  logo: string
  played: number
  wins: number
  draws: number
  losses: number
  gf: number
  ga: number
  gd: number
  points: number
  note: string | null
}

export type WorldCompetitionDetail = {
  competition: WorldCompetition
  standings: WorldStandingRow[]
  standingsStatus: 'available' | 'unavailable'
  standingsNote: string
  matchdays: MatchdayGroup[]
  fixturesCount: number
  updatedAt: string
  freshness: 'live' | 'cached' | 'unavailable'
  notice: string | null
}

export type RecentMatchEntry = {
  id: string
  date: string
  competitionName: string
  opponentName: string
  opponentAbbr: string
  opponentLogo: string
  isHome: boolean
  goalsFor: number
  goalsAgainst: number
  result: 'W' | 'D' | 'L'
  scoreLabel: string
}

export type SplitPerformance = {
  played: number
  wins: number
  draws: number
  losses: number
  goalsFor: number
  goalsAgainst: number
  avgGoalsFor: number | null
  avgGoalsAgainst: number | null
  cleanSheets: number
}

export type TeamPerformanceStats = {
  teamId: string
  teamName: string
  abbreviation: string
  logo: string
  leaguePosition: number | null
  leaguePoints: number | null
  leaguePlayed: number | null
  leagueGd: number | null
  sampleSize: number
  recentMatches: RecentMatchEntry[]
  wins: number
  draws: number
  losses: number
  goalsScored: number
  goalsConceded: number
  avgGoalsScored: number | null
  avgGoalsConceded: number | null
  bttsCount: number
  bttsPct: number | null
  over15Count: number
  over15Pct: number | null
  over25Count: number
  over25Pct: number | null
  over35Count: number
  over35Pct: number | null
  cleanSheets: number
  cleanSheetPct: number | null
  failedToScore: number
  homeSplit: SplitPerformance
  awaySplit: SplitPerformance
  dataNote: string | null
}

export type HeadToHeadMeeting = {
  id: string
  date: string
  scoreLabel: string
  homeName: string
  awayName: string
  homeScore: number
  awayScore: number
  winner: 'home' | 'away' | 'draw'
}

export type HeadToHeadSummary = {
  available: boolean
  summaryText: string
  totalMeetings: number
  homeTeamWins: number
  draws: number
  awayTeamWins: number
  bttsCount: number
  over25Count: number
  meetings: HeadToHeadMeeting[]
  unavailableReason: string | null
}

export type RawMatchStatItem = {
  label: string
  homeValue: string
  awayValue: string
}

export type WorldMatchStats = {
  fixture: WorldFixture
  homeStats: TeamPerformanceStats
  awayStats: TeamPerformanceStats
  headToHead: HeadToHeadSummary
  matchStats: RawMatchStatItem[]
  trends: string[]
  unavailableFields: string[]
  updatedAt: string
  freshness: 'live' | 'cached' | 'unavailable'
}

export type MatchProbabilityEstimate = {
  available: boolean
  unavailableReason: string | null
  sampleQuality: 'standard' | 'limited' | 'insufficient'
  uncertaintyBandPct: number | null
  expectedHomeGoals: number | null
  expectedAwayGoals: number | null
  homeWinPct: number | null
  drawPct: number | null
  awayWinPct: number | null
  bttsPct: number | null
  over15Pct: number | null
  over25Pct: number | null
  over35Pct: number | null
  topAngleLabel: string | null
  topAnglePct: number | null
  notes: string[]
  methodSummary: string
}

export type WorldMatchAnalysis = {
  competition: WorldCompetition
  stats: WorldMatchStats
  estimate: MatchProbabilityEstimate
  updatedAt: string
}
