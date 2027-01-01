import type { EntityMatch, SourceRegion } from './types'

type TeamDictEntry = {
  id: string
  name: string
  leagueSlug: string
  region: SourceRegion
  patterns: RegExp[]
  /** If any exclusion regex matches the same text, skip match unless an unambiguous full name matches. */
  disambiguateAgainst?: RegExp[]
  /** Required context regex if alias is ambiguous (e.g., 'arsenal' in South America). */
  requiresContext?: RegExp
  unambiguousPatterns?: RegExp[]
}

const TEAM_DICTIONARY: TeamDictEntry[] = [
  // ---------- Premier League ----------
  {
    id: 'eng.1:team:arsenal',
    name: 'Arsenal',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\barsenal\b/i, /\bgunners\b/i],
    disambiguateAgainst: [/\barsenal (de )?sarand[ií]\b/i, /\barsenal tula\b/i, /\bberkshire arsenal\b/i],
  },
  {
    id: 'eng.1:team:aston-villa',
    name: 'Aston Villa',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\baston villa\b/i],
  },
  {
    id: 'eng.1:team:bournemouth',
    name: 'Bournemouth',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bbournemouth\b/i, /\bcherries\b/i],
  },
  {
    id: 'eng.1:team:brentford',
    name: 'Brentford',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bbrentford\b/i],
  },
  {
    id: 'eng.1:team:brighton-hove-albion',
    name: 'Brighton',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bbrighton\b/i, /\bseagulls\b/i],
  },
  {
    id: 'eng.1:team:chelsea',
    name: 'Chelsea',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bchelsea\b/i],
  },
  {
    id: 'eng.1:team:crystal-palace',
    name: 'Crystal Palace',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bcrystal palace\b/i],
  },
  {
    id: 'eng.1:team:everton',
    name: 'Everton',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\beverton\b/i, /\btoffees\b/i],
    disambiguateAgainst: [/\beverton (de )?vi[nñ]a\b/i],
  },
  {
    id: 'eng.1:team:fulham',
    name: 'Fulham',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bfulham\b/i],
  },
  {
    id: 'eng.1:team:liverpool',
    name: 'Liverpool',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bliverpool\b/i],
    disambiguateAgainst: [/\bliverpool (fc )?montevideo\b/i, /\beverton\b.*\bliverpool city\b/i],
  },
  {
    id: 'eng.1:team:manchester-city',
    name: 'Manchester City',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bmanchester city\b/i, /\bman city\b/i],
  },
  {
    id: 'eng.1:team:manchester-united',
    name: 'Manchester United',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bmanchester united\b/i, /\bmanchester utd\b/i, /\bman united\b/i, /\bman utd\b/i, /\bred devils\b/i],
  },
  {
    id: 'eng.1:team:newcastle-united',
    name: 'Newcastle United',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bnewcastle united\b/i, /\bnewcastle utd\b/i, /\bnewcastle\b/i, /\bmagpies\b/i],
    disambiguateAgainst: [/\bnewcastle jets\b/i],
  },
  {
    id: 'eng.1:team:nottingham-forest',
    name: 'Nottingham Forest',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bnottingham forest\b/i, /\bnott'?m forest\b/i],
  },
  {
    id: 'eng.1:team:tottenham-hotspur',
    name: 'Tottenham Hotspur',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\btottenham hotspur\b/i, /\btottenham\b/i, /\bspurs\b/i],
    disambiguateAgainst: [/\bsan antonio spurs\b/i, /\bnba\b/i],
  },
  {
    id: 'eng.1:team:west-ham-united',
    name: 'West Ham United',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bwest ham united\b/i, /\bwest ham\b/i, /\bhammers\b/i],
  },
  {
    id: 'eng.1:team:wolverhampton-wanderers',
    name: 'Wolves',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bwolverhampton wanderers\b/i, /\bwolverhampton\b/i, /\bwolves\b/i],
    disambiguateAgainst: [/\btimberwolves\b/i],
  },
  {
    id: 'eng.1:team:leicester-city',
    name: 'Leicester City',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bleicester city\b/i, /\bleicester\b/i],
  },
  {
    id: 'eng.1:team:leeds-united',
    name: 'Leeds United',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bleeds united\b/i, /\bleeds utd\b/i, /\bleeds\b/i],
  },
  {
    id: 'eng.1:team:sunderland',
    name: 'Sunderland',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bsunderland\b/i],
  },
  {
    id: 'eng.1:team:burnley',
    name: 'Burnley',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bburnley\b/i],
  },
  {
    id: 'eng.1:team:ipswich-town',
    name: 'Ipswich Town',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bipswich town\b/i, /\bipswich\b/i],
  },
  {
    id: 'eng.1:team:southampton',
    name: 'Southampton',
    leagueSlug: 'eng.1',
    region: 'international',
    patterns: [/\bsouthampton\b/i],
  },
  {
    id: 'eng.1:team:sheffield-united',
    name: 'Sheffield United',
    leagueSlug: 'eng.2',
    region: 'international',
    patterns: [/\bsheffield united\b/i, /\bsheffield utd\b/i],
  },

  // ---------- European Giants ----------
  {
    id: 'esp.1:team:real-madrid',
    name: 'Real Madrid',
    leagueSlug: 'esp.1',
    region: 'international',
    patterns: [/\breal madrid\b/i, /\blos blancos\b/i],
    disambiguateAgainst: [/\breal madrid baloncesto\b/i],
  },
  {
    id: 'esp.1:team:barcelona',
    name: 'Barcelona',
    leagueSlug: 'esp.1',
    region: 'international',
    patterns: [/\bfc barcelona\b/i, /\bbarcelona\b/i, /\bbar[cç]a\b/i],
    disambiguateAgainst: [/\bbarcelona sc\b/i, /\bbarcelona sporting club\b/i],
  },
  {
    id: 'esp.1:team:atletico-de-madrid',
    name: 'Atletico Madrid',
    leagueSlug: 'esp.1',
    region: 'international',
    patterns: [/\batl[eé]tico (?:de )?madrid\b/i, /\batletico madrid\b/i, /\batleti\b/i],
  },
  {
    id: 'esp.1:team:real-betis',
    name: 'Real Betis',
    leagueSlug: 'esp.1',
    region: 'international',
    patterns: [/\breal betis\b/i],
  },
  {
    id: 'esp.1:team:real-sociedad',
    name: 'Real Sociedad',
    leagueSlug: 'esp.1',
    region: 'international',
    patterns: [/\breal sociedad\b/i],
  },
  {
    id: 'esp.1:team:athletic-club',
    name: 'Athletic Club',
    leagueSlug: 'esp.1',
    region: 'international',
    patterns: [/\bathletic bilbao\b/i, /\bathletic club\b/i],
  },
  {
    id: 'ita.1:team:inter-milan',
    name: 'Inter Milan',
    leagueSlug: 'ita.1',
    region: 'international',
    patterns: [/\binter milan\b/i, /\binternazionale\b/i, /\bnerazzurri\b/i, /\binter\b/i],
    unambiguousPatterns: [/\binter milan\b/i, /\binternazionale\b/i, /\bnerazzurri\b/i],
    disambiguateAgainst: [/\binter miami\b/i, /\binter kashi\b/i, /\binternacional\b/i, /\binter turku\b/i],
  },
  {
    id: 'ita.1:team:milan',
    name: 'AC Milan',
    leagueSlug: 'ita.1',
    region: 'international',
    patterns: [/\bac milan\b/i, /\brossoneri\b/i],
    disambiguateAgainst: [/\binter milan\b/i],
  },
  {
    id: 'ita.1:team:juventus',
    name: 'Juventus',
    leagueSlug: 'ita.1',
    region: 'international',
    patterns: [/\bjuventus\b/i, /\bjuve\b/i],
  },
  {
    id: 'ita.1:team:napoli',
    name: 'Napoli',
    leagueSlug: 'ita.1',
    region: 'international',
    patterns: [/\bnapoli\b/i],
  },
  {
    id: 'ita.1:team:roma',
    name: 'AS Roma',
    leagueSlug: 'ita.1',
    region: 'international',
    patterns: [/\bas roma\b/i, /\broma\b/i],
  },
  {
    id: 'ger.1:team:bayern-munich',
    name: 'Bayern Munich',
    leagueSlug: 'ger.1',
    region: 'international',
    patterns: [/\bbayern munich\b/i, /\bbayern m[uü]nchen\b/i, /\bbayern\b/i],
    disambiguateAgainst: [/\bbayer leverkusen\b/i],
  },
  {
    id: 'ger.1:team:borussia-dortmund',
    name: 'Borussia Dortmund',
    leagueSlug: 'ger.1',
    region: 'international',
    patterns: [/\bborussia dortmund\b/i, /\bdortmund\b/i, /\bbvb\b/i],
  },
  {
    id: 'ger.1:team:bayer-leverkusen',
    name: 'Bayer Leverkusen',
    leagueSlug: 'ger.1',
    region: 'international',
    patterns: [/\bbayer leverkusen\b/i, /\bleverkusen\b/i],
  },
  {
    id: 'fra.1:team:paris-saint-germain',
    name: 'PSG',
    leagueSlug: 'fra.1',
    region: 'international',
    patterns: [/\bparis saint[- ]germain\b/i, /\bpsg\b/i],
  },
  {
    id: 'por.1:team:sporting-cp',
    name: 'Sporting CP',
    leagueSlug: 'por.1',
    region: 'international',
    patterns: [/\bsporting cp\b/i, /\bsporting lisbon\b/i],
    disambiguateAgainst: [/\bsporting kansas\b/i, /\bsporting gij[oó]n\b/i, /\bsporting cristal\b/i],
  },
  {
    id: 'por.1:team:benfica',
    name: 'Benfica',
    leagueSlug: 'por.1',
    region: 'international',
    patterns: [/\bbenfica\b/i],
  },
  {
    id: 'por.1:team:fc-porto',
    name: 'FC Porto',
    leagueSlug: 'por.1',
    region: 'international',
    patterns: [/\bfc porto\b/i, /\bporto\b/i],
  },
  {
    id: 'ned.1:team:ajax',
    name: 'Ajax',
    leagueSlug: 'ned.1',
    region: 'international',
    patterns: [/\bajax\b/i],
    disambiguateAgainst: [/\bcape town spurs\b/i, /\bajax cape town\b/i],
  },
  {
    id: 'usa.1:team:inter-miami',
    name: 'Inter Miami',
    leagueSlug: 'usa.1',
    region: 'international',
    patterns: [/\binter miami\b/i],
  },

  // ---------- South African & African Clubs ----------
  {
    id: 'rsa.1:team:mamelodi-sundowns',
    name: 'Mamelodi Sundowns',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bmamelodi sundowns\b/i, /\bsundowns\b/i, /\bmasandawana\b/i],
  },
  {
    id: 'rsa.1:team:kaizer-chiefs',
    name: 'Kaizer Chiefs',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bkaizer chiefs\b/i, /\bamakhosi\b/i],
  },
  {
    id: 'rsa.1:team:orlando-pirates',
    name: 'Orlando Pirates',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\borlando pirates\b/i, /\bbuccaneers\b/i, /\bezinho zezwe\b/i, /\bbucs\b/i],
    disambiguateAgainst: [/\btampa bay buccaneers\b/i, /\bnfl\b/i, /\bpittsburgh pirates\b/i],
  },
  {
    id: 'rsa.1:team:supersport-united',
    name: 'SuperSport United',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    // Strictly require "United" or nickname so broadcaster "SuperSport" is NEVER confused with the club!
    patterns: [/\bsupersport united\b/i, /\bsupersport utd\b/i, /\bmatsatsantsa\b/i],
  },
  {
    id: 'rsa.1:team:stellenbosch',
    name: 'Stellenbosch',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bstellenbosch fc\b/i, /\bstellenbosch\b/i, /\bstellies\b/i],
  },
  {
    id: 'rsa.1:team:sekhukhune-united',
    name: 'Sekhukhune United',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bsekhukhune united\b/i, /\bsekhukhune\b/i, /\bbabina noko\b/i],
  },
  {
    id: 'rsa.1:team:amazulu',
    name: 'AmaZulu',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bamazulu\b/i, /\busuthu\b/i],
  },
  {
    id: 'rsa.1:team:cape-town-city',
    name: 'Cape Town City',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bcape town city\b/i],
  },
  {
    id: 'rsa.1:team:ts-galaxy',
    name: 'TS Galaxy',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bts galaxy\b/i],
  },
  {
    id: 'rsa.1:team:golden-arrows',
    name: 'Golden Arrows',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bgolden arrows\b/i, /\blamontville\b/i],
  },
  {
    id: 'rsa.1:team:polokwane-city',
    name: 'Polokwane City',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bpolokwane city\b/i],
  },
  {
    id: 'rsa.1:team:chippa-united',
    name: 'Chippa United',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bchippa united\b/i, /\bchippa\b/i],
  },
  {
    id: 'rsa.1:team:royal-am',
    name: 'Royal AM',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\broyal am\b/i],
  },
  {
    id: 'rsa.1:team:richards-bay',
    name: 'Richards Bay',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\brichards bay fc\b/i, /\brichards bay\b/i],
  },
  {
    id: 'rsa.1:team:marumo-gallants',
    name: 'Marumo Gallants',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bmarumo gallants\b/i],
  },
  {
    id: 'rsa.1:team:magesi',
    name: 'Magesi FC',
    leagueSlug: 'rsa.1',
    region: 'south-africa',
    patterns: [/\bmagesi\b/i],
  },
  {
    id: 'caf.champions:team:al-ahly',
    name: 'Al Ahly',
    leagueSlug: 'caf.champions',
    region: 'africa',
    patterns: [/\bal ahly\b/i, /\bal-ahly\b/i],
  },
  {
    id: 'caf.champions:team:pyramids',
    name: 'Pyramids FC',
    leagueSlug: 'caf.champions',
    region: 'africa',
    patterns: [/\bpyramids fc\b/i],
  },
  {
    id: 'caf.champions:team:esperance',
    name: 'Esperance Tunis',
    leagueSlug: 'caf.champions',
    region: 'africa',
    patterns: [/\besp[eé]rance\b/i],
  },
  {
    id: 'caf.champions:team:zamalek',
    name: 'Zamalek',
    leagueSlug: 'caf.champions',
    region: 'africa',
    patterns: [/\bzamalek\b/i],
  },

  // ---------- National Teams ----------
  {
    id: 'national:team:south-africa',
    name: 'Bafana Bafana',
    leagueSlug: 'caf.nations',
    region: 'south-africa',
    patterns: [/\bbafana bafana\b/i, /\bbafana\b/i, /\bbanyana banyana\b/i],
  },
  {
    id: 'national:team:nigeria',
    name: 'Nigeria',
    leagueSlug: 'caf.nations',
    region: 'africa',
    patterns: [/\bsuper eagles\b/i, /\bnigeria\b/i],
  },
  {
    id: 'national:team:morocco',
    name: 'Morocco',
    leagueSlug: 'caf.nations',
    region: 'africa',
    patterns: [/\bmorocco\b/i, /\batlas lions\b/i],
  },
  {
    id: 'national:team:senegal',
    name: 'Senegal',
    leagueSlug: 'caf.nations',
    region: 'africa',
    patterns: [/\bsenegal\b/i],
  },
  {
    id: 'national:team:egypt',
    name: 'Egypt',
    leagueSlug: 'caf.nations',
    region: 'africa',
    patterns: [/\begypt\b/i, /\bpharaohs\b/i],
  },
]

type CompetitionDictEntry = {
  id: string
  name: string
  region: SourceRegion
  patterns: RegExp[]
}

const COMPETITION_DICTIONARY: CompetitionDictEntry[] = [
  { id: 'eng.1', name: 'Premier League', region: 'international', patterns: [/\bpremier league\b/i, /\bepl\b/i] },
  { id: 'eng.2', name: 'Championship', region: 'international', patterns: [/\befl championship\b/i, /\bchampionship\b/i] },
  { id: 'eng.fa', name: 'FA Cup', region: 'international', patterns: [/\bfa cup\b/i] },
  { id: 'eng.carabao', name: 'Carabao Cup', region: 'international', patterns: [/\bcarabao cup\b/i, /\befl cup\b/i] },
  { id: 'esp.1', name: 'La Liga', region: 'international', patterns: [/\bla liga\b/i, /\blaliga\b/i] },
  { id: 'ita.1', name: 'Serie A', region: 'international', patterns: [/\bserie a\b/i] },
  { id: 'ger.1', name: 'Bundesliga', region: 'international', patterns: [/\bbundesliga\b/i] },
  { id: 'fra.1', name: 'Ligue 1', region: 'international', patterns: [/\bligue 1\b/i] },
  { id: 'por.1', name: 'Primeira Liga', region: 'international', patterns: [/\bprimeira liga\b/i] },
  { id: 'ned.1', name: 'Eredivisie', region: 'international', patterns: [/\beredivisie\b/i] },
  { id: 'uefa.champions', name: 'Champions League', region: 'international', patterns: [/\buefa champions league\b/i, /\bchampions league\b/i, /\bucl\b/i] },
  { id: 'uefa.europa', name: 'Europa League', region: 'international', patterns: [/\beuropa league\b/i] },
  { id: 'uefa.conference', name: 'Conference League', region: 'international', patterns: [/\bconference league\b/i] },
  { id: 'fifa.world', name: 'FIFA World Cup', region: 'international', patterns: [/\bworld cup\b/i] },
  { id: 'fifa.cwc', name: 'Club World Cup', region: 'international', patterns: [/\bclub world cup\b/i] },
  { id: 'rsa.1', name: 'Betway Premiership (PSL)', region: 'south-africa', patterns: [/\bbetway premiership\b/i, /\bpremiership\b/i, /\bdstv premiership\b/i, /\bpsl\b/i] },
  { id: 'rsa.nfd', name: 'Motsepe Foundation Championship', region: 'south-africa', patterns: [/\bmotsepe foundation\b/i, /\bnfd\b/i] },
  { id: 'rsa.mtn8', name: 'MTN8', region: 'south-africa', patterns: [/\bmtn8\b/i, /\bmtn 8\b/i] },
  { id: 'rsa.nedbank', name: 'Nedbank Cup', region: 'south-africa', patterns: [/\bnedbank cup\b/i] },
  { id: 'rsa.carling', name: 'Carling Knockout', region: 'south-africa', patterns: [/\bcarling knockout\b/i] },
  { id: 'caf.champions', name: 'CAF Champions League', region: 'africa', patterns: [/\bcaf champions league\b/i, /\bcaf cl\b/i] },
  { id: 'caf.confed', name: 'CAF Confederation Cup', region: 'africa', patterns: [/\bcaf confederation cup\b/i, /\bconfederation cup\b/i] },
  { id: 'caf.nations', name: 'AFCON', region: 'africa', patterns: [/\bafcon\b/i, /\bafrica cup of nations\b/i] },
]

type PlayerDictEntry = {
  id: string
  name: string
  leagueSlug: string
  patterns: RegExp[]
}

// High-signal unambiguous full-name / distinctive player dictionary.
// Common surnames alone are intentionally avoided to prevent false matches.
const PLAYER_DICTIONARY: PlayerDictEntry[] = [
  { id: 'player:erling-haaland', name: 'Erling Haaland', leagueSlug: 'eng.1', patterns: [/\berling haaland\b/i, /\bhaaland\b/i] },
  { id: 'player:mohamed-salah', name: 'Mohamed Salah', leagueSlug: 'eng.1', patterns: [/\bmohamed salah\b/i, /\bmo salah\b/i] },
  { id: 'player:bukayo-saka', name: 'Bukayo Saka', leagueSlug: 'eng.1', patterns: [/\bbukayo saka\b/i] },
  { id: 'player:cole-palmer', name: 'Cole Palmer', leagueSlug: 'eng.1', patterns: [/\bcole palmer\b/i] },
  { id: 'player:bruno-fernandes', name: 'Bruno Fernandes', leagueSlug: 'eng.1', patterns: [/\bbruno fernandes\b/i] },
  { id: 'player:martin-odegaard', name: 'Martin Odegaard', leagueSlug: 'eng.1', patterns: [/\bmartin [oø]degaard\b/i, /\b[oø]degaard\b/i] },
  { id: 'player:marcus-rashford', name: 'Marcus Rashford', leagueSlug: 'eng.1', patterns: [/\bmarcus rashford\b/i, /\brashford\b/i] },
  { id: 'player:alexander-isak', name: 'Alexander Isak', leagueSlug: 'eng.1', patterns: [/\balexander isak\b/i] },
  { id: 'player:declan-rice', name: 'Declan Rice', leagueSlug: 'eng.1', patterns: [/\bdeclan rice\b/i] },
  { id: 'player:kylian-mbappe', name: 'Kylian Mbappé', leagueSlug: 'esp.1', patterns: [/\bkylian mbapp[eé]\b/i, /\bmbapp[eé]\b/i] },
  { id: 'player:vinicius-jr', name: 'Vinicius Jr', leagueSlug: 'esp.1', patterns: [/\bvin[ií]cius jr\b/i, /\bvinicius junior\b/i] },
  { id: 'player:jude-bellingham', name: 'Jude Bellingham', leagueSlug: 'esp.1', patterns: [/\bjude bellingham\b/i] },
  { id: 'player:lamine-yamal', name: 'Lamine Yamal', leagueSlug: 'esp.1', patterns: [/\blamine yamal\b/i, /\byamal\b/i] },
  { id: 'player:robert-lewandowski', name: 'Robert Lewandowski', leagueSlug: 'esp.1', patterns: [/\blewandowski\b/i] },
  { id: 'player:harry-kane', name: 'Harry Kane', leagueSlug: 'ger.1', patterns: [/\bharry kane\b/i] },
  { id: 'player:victor-osimhen', name: 'Victor Osimhen', leagueSlug: 'international', patterns: [/\bvictor osimhen\b/i, /\bosimhen\b/i] },
  { id: 'player:ronwen-williams', name: 'Ronwen Williams', leagueSlug: 'rsa.1', patterns: [/\bronwen williams\b/i] },
  { id: 'player:themba-zwane', name: 'Themba Zwane', leagueSlug: 'rsa.1', patterns: [/\bthemba zwane\b/i] },
  { id: 'player:percy-tau', name: 'Percy Tau', leagueSlug: 'rsa.1', patterns: [/\bpercy tau\b/i] },
  { id: 'player:lyle-foster', name: 'Lyle Foster', leagueSlug: 'eng.1', patterns: [/\blyle foster\b/i] },
  { id: 'player:teboho-mokoena', name: 'Teboho Mokoena', leagueSlug: 'rsa.1', patterns: [/\bteboho mokoena\b/i] },
  { id: 'player:relebohile-mofokeng', name: 'Relebohile Mofokeng', leagueSlug: 'rsa.1', patterns: [/\brelebohile mofokeng\b/i, /\bmofokeng\b/i] },
  { id: 'player:iqraam-rayners', name: 'Iqraam Rayners', leagueSlug: 'rsa.1', patterns: [/\biqraam rayners\b/i] },
  { id: 'player:oswin-appollis', name: 'Oswin Appollis', leagueSlug: 'rsa.1', patterns: [/\boswin appollis\b/i] },
  { id: 'player:monnapule-saleng', name: 'Monnapule Saleng', leagueSlug: 'rsa.1', patterns: [/\bmonnapule saleng\b/i] },
]

export function extractEntities(title: string, excerpt: string | null = null): {
  teams: EntityMatch[]
  competitions: EntityMatch[]
  players: EntityMatch[]
} {
  const haystackTitle = title
  const haystackAll = excerpt ? `${title} ${excerpt}` : title

  const teams: EntityMatch[] = []
  const seenTeams = new Set<string>()
  for (const entry of TEAM_DICTIONARY) {
    if (seenTeams.has(entry.id)) continue
    const excluded = entry.disambiguateAgainst?.some((re) => re.test(haystackAll)) ?? false
    const matchedUnambiguous = entry.unambiguousPatterns?.some((re) => re.test(haystackAll)) ?? false
    if (excluded && !matchedUnambiguous) continue

    const inTitle = entry.patterns.some((re) => re.test(haystackTitle))
    const inBody = !inTitle && entry.patterns.some((re) => re.test(haystackAll))
    if (!inTitle && !inBody) continue

    // Ambiguous short token (like 'inter' or 'arsenal') requires non-conflicting context
    if (entry.requiresContext && !entry.requiresContext.test(haystackAll)) continue

    seenTeams.add(entry.id)
    teams.push({
      id: entry.id,
      name: entry.name,
      type: 'team',
      leagueSlug: entry.leagueSlug,
      region: entry.region,
      confidence: inTitle ? 0.94 : 0.72,
    })
  }

  // Prevent "Manchester United" vs "United" overlaps or "Real Madrid" vs "Madrid"
  // Also keep CAF Champions League distinct from UEFA Champions League!
  const competitions: EntityMatch[] = []
  const seenComps = new Set<string>()
  const hasCafCl = /\bcaf champions league\b|\bcaf cl\b/i.test(haystackAll)
  for (const entry of COMPETITION_DICTIONARY) {
    if (seenComps.has(entry.id)) continue
    if (entry.id === 'uefa.champions' && hasCafCl && !/\buefa champions league\b/i.test(haystackAll)) {
      continue
    }
    const inTitle = entry.patterns.some((re) => re.test(haystackTitle))
    const inBody = !inTitle && entry.patterns.some((re) => re.test(haystackAll))
    if (!inTitle && !inBody) continue
    seenComps.add(entry.id)
    competitions.push({
      id: entry.id,
      name: entry.name,
      type: 'competition',
      leagueSlug: entry.id,
      region: entry.region,
      confidence: inTitle ? 0.95 : 0.74,
    })
  }

  const players: EntityMatch[] = []
  const seenPlayers = new Set<string>()
  for (const entry of PLAYER_DICTIONARY) {
    if (seenPlayers.has(entry.id)) continue
    const inTitle = entry.patterns.some((re) => re.test(haystackTitle))
    const inBody = !inTitle && entry.patterns.some((re) => re.test(haystackAll))
    if (!inTitle && !inBody) continue
    seenPlayers.add(entry.id)
    players.push({
      id: entry.id,
      name: entry.name,
      type: 'player',
      leagueSlug: entry.leagueSlug,
      confidence: inTitle ? 0.92 : 0.7,
    })
  }

  return { teams, competitions, players }
}

/**
 * Checks if an article strictly matches a specific team (by canonical ID or exact name),
 * guarding against similarly named clubs (e.g. Manchester City vs Manchester United,
 * Inter Milan vs AC Milan vs Inter Miami, SuperSport vs SuperSport United).
 */
export function articleMatchesTeam(
  article: { title: string; teams: EntityMatch[] },
  teamIdOrName: string,
  leagueSlug?: string,
): boolean {
  const needle = teamIdOrName.toLowerCase().trim()
  if (!needle) return false

  // 1. Canonical ID match first
  for (const team of article.teams) {
    if (team.id.toLowerCase() === needle) return true
    if (
      team.name.toLowerCase() === needle &&
      (!leagueSlug || !team.leagueSlug || team.leagueSlug === leagueSlug)
    ) {
      return true
    }
  }

  // 2. Strict full-name word-boundary fallback (only for names >= 6 chars, avoiding bare 'united'/'city'/'inter')
  const genericTokens = new Set(['united', 'city', 'inter', 'real', 'sporting', 'athletic', 'supersport', 'milan'])
  if (needle.length >= 6 && !genericTokens.has(needle)) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(article.title)) {
      return true
    }
  }
  return false
}
