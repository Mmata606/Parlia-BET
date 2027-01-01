export type VerifiedStadium = {
  id: string
  name: string
  city: string
  country: string
  region: 'europe' | 'south-africa' | 'international'
  lat: number
  lon: number
  clubs: string[]
  venueAliases: string[]
}

/**
 * Verified football stadium coordinates (decimal degrees, WGS84).
 * Unknown venues return null — coordinates are never fabricated.
 */
export const VERIFIED_STADIUMS: VerifiedStadium[] = [
  // South Africa (PSL & National)
  {
    id: 'fnb-stadium',
    name: 'FNB Stadium (Soccer City)',
    city: 'Johannesburg',
    country: 'South Africa',
    region: 'south-africa',
    lat: -26.2348,
    lon: 27.9826,
    clubs: ['Kaizer Chiefs', 'Bafana Bafana', 'South Africa'],
    venueAliases: ['fnb stadium', 'soccer city', 'calabash'],
  },
  {
    id: 'loftus-versfeld',
    name: 'Loftus Versfeld Stadium',
    city: 'Pretoria',
    country: 'South Africa',
    region: 'south-africa',
    lat: -25.7532,
    lon: 28.2229,
    clubs: ['Mamelodi Sundowns'],
    venueAliases: ['loftus versfeld'],
  },
  {
    id: 'orlando-stadium',
    name: 'Orlando Stadium',
    city: 'Soweto, Johannesburg',
    country: 'South Africa',
    region: 'south-africa',
    lat: -26.2323,
    lon: 27.9219,
    clubs: ['Orlando Pirates'],
    venueAliases: ['orlando stadium'],
  },
  {
    id: 'dhl-stadium',
    name: 'DHL Stadium (Cape Town Stadium)',
    city: 'Cape Town',
    country: 'South Africa',
    region: 'south-africa',
    lat: -33.9035,
    lon: 18.4112,
    clubs: ['Cape Town City'],
    venueAliases: ['cape town stadium', 'dhl stadium', 'green point'],
  },
  {
    id: 'moses-mabhida',
    name: 'Moses Mabhida Stadium',
    city: 'Durban',
    country: 'South Africa',
    region: 'south-africa',
    lat: -29.8289,
    lon: 31.0304,
    clubs: ['AmaZulu'],
    venueAliases: ['moses mabhida'],
  },

  // England (Premier League)
  {
    id: 'emirates-stadium',
    name: 'Emirates Stadium',
    city: 'London',
    country: 'England',
    region: 'europe',
    lat: 51.5549,
    lon: -0.1084,
    clubs: ['Arsenal'],
    venueAliases: ['emirates stadium'],
  },
  {
    id: 'anfield',
    name: 'Anfield',
    city: 'Liverpool',
    country: 'England',
    region: 'europe',
    lat: 53.4308,
    lon: -2.9608,
    clubs: ['Liverpool'],
    venueAliases: ['anfield'],
  },
  {
    id: 'etihad-stadium',
    name: 'Etihad Stadium',
    city: 'Manchester',
    country: 'England',
    region: 'europe',
    lat: 53.4831,
    lon: -2.2004,
    clubs: ['Manchester City', 'Man City'],
    venueAliases: ['etihad stadium', 'city of manchester'],
  },
  {
    id: 'old-trafford',
    name: 'Old Trafford',
    city: 'Manchester',
    country: 'England',
    region: 'europe',
    lat: 53.4631,
    lon: -2.2913,
    clubs: ['Manchester United', 'Man Utd', 'Man United'],
    venueAliases: ['old trafford'],
  },
  {
    id: 'stamford-bridge',
    name: 'Stamford Bridge',
    city: 'London',
    country: 'England',
    region: 'europe',
    lat: 51.4817,
    lon: -0.191,
    clubs: ['Chelsea'],
    venueAliases: ['stamford bridge'],
  },
  {
    id: 'tottenham-hotspur-stadium',
    name: 'Tottenham Hotspur Stadium',
    city: 'London',
    country: 'England',
    region: 'europe',
    lat: 51.6042,
    lon: -0.0662,
    clubs: ['Tottenham Hotspur', 'Tottenham', 'Spurs'],
    venueAliases: ['tottenham hotspur stadium'],
  },
  {
    id: 'st-james-park',
    name: "St James' Park",
    city: 'Newcastle',
    country: 'England',
    region: 'europe',
    lat: 54.9756,
    lon: -1.6217,
    clubs: ['Newcastle United', 'Newcastle'],
    venueAliases: ["st james' park", 'st. james park', 'st james park'],
  },
  {
    id: 'villa-park',
    name: 'Villa Park',
    city: 'Birmingham',
    country: 'England',
    region: 'europe',
    lat: 52.5092,
    lon: -1.8848,
    clubs: ['Aston Villa'],
    venueAliases: ['villa park'],
  },
  {
    id: 'london-stadium',
    name: 'London Stadium',
    city: 'London',
    country: 'England',
    region: 'europe',
    lat: 51.5387,
    lon: -0.0166,
    clubs: ['West Ham United', 'West Ham'],
    venueAliases: ['london stadium'],
  },
  {
    id: 'amex-stadium',
    name: 'Amex Stadium',
    city: 'Brighton',
    country: 'England',
    region: 'europe',
    lat: 50.8616,
    lon: -0.0837,
    clubs: ['Brighton', 'Brighton & Hove Albion'],
    venueAliases: ['american express', 'amex stadium', 'falmer'],
  },
  {
    id: 'goodison-hill-dickinson',
    name: 'Everton Stadium (Bramley-Moore Dock)',
    city: 'Liverpool',
    country: 'England',
    region: 'europe',
    lat: 53.428,
    lon: -3.0033,
    clubs: ['Everton'],
    venueAliases: ['hill dickinson', 'bramley-moore', 'everton stadium', 'goodison park'],
  },
  {
    id: 'wembley',
    name: 'Wembley Stadium',
    city: 'London',
    country: 'England',
    region: 'europe',
    lat: 51.556,
    lon: -0.2795,
    clubs: ['England'],
    venueAliases: ['wembley'],
  },

  // Spain, Italy, Germany, France, Portugal
  {
    id: 'santiago-bernabeu',
    name: 'Estadio Santiago Bernabéu',
    city: 'Madrid',
    country: 'Spain',
    region: 'europe',
    lat: 40.453,
    lon: -3.6883,
    clubs: ['Real Madrid'],
    venueAliases: ['santiago bernabeu', 'bernabeu'],
  },
  {
    id: 'camp-nou',
    name: 'Spotify Camp Nou',
    city: 'Barcelona',
    country: 'Spain',
    region: 'europe',
    lat: 41.3809,
    lon: 2.1228,
    clubs: ['Barcelona', 'FC Barcelona'],
    venueAliases: ['camp nou', 'lluis companys', 'montjuic'],
  },
  {
    id: 'metropolitano',
    name: 'Riyadh Air Metropolitano',
    city: 'Madrid',
    country: 'Spain',
    region: 'europe',
    lat: 40.4362,
    lon: -3.5995,
    clubs: ['Atletico Madrid', 'Atlético Madrid'],
    venueAliases: ['metropolitano'],
  },
  {
    id: 'san-siro',
    name: 'San Siro (Giuseppe Meazza)',
    city: 'Milan',
    country: 'Italy',
    region: 'europe',
    lat: 45.4781,
    lon: 9.124,
    clubs: ['Inter Milan', 'AC Milan', 'Inter', 'Milan'],
    venueAliases: ['san siro', 'giuseppe meazza'],
  },
  {
    id: 'allianz-stadium-turin',
    name: 'Allianz Stadium',
    city: 'Turin',
    country: 'Italy',
    region: 'europe',
    lat: 45.1096,
    lon: 7.6413,
    clubs: ['Juventus'],
    venueAliases: ['allianz stadium'],
  },
  {
    id: 'allianz-arena',
    name: 'Allianz Arena',
    city: 'Munich',
    country: 'Germany',
    region: 'europe',
    lat: 48.2188,
    lon: 11.6247,
    clubs: ['Bayern Munich', 'Bayern'],
    venueAliases: ['allianz arena'],
  },
  {
    id: 'signal-iduna-park',
    name: 'Signal Iduna Park',
    city: 'Dortmund',
    country: 'Germany',
    region: 'europe',
    lat: 51.4926,
    lon: 7.4519,
    clubs: ['Borussia Dortmund', 'Dortmund'],
    venueAliases: ['signal iduna', 'westfalenstadion'],
  },
  {
    id: 'parc-des-princes',
    name: 'Parc des Princes',
    city: 'Paris',
    country: 'France',
    region: 'europe',
    lat: 48.8414,
    lon: 2.253,
    clubs: ['Paris Saint-Germain', 'PSG'],
    venueAliases: ['parc des princes'],
  },
  {
    id: 'estadio-da-luz',
    name: 'Estádio da Luz',
    city: 'Lisbon',
    country: 'Portugal',
    region: 'europe',
    lat: 38.7527,
    lon: -9.1847,
    clubs: ['Benfica'],
    venueAliases: ['da luz'],
  },
]

export function findVerifiedStadium(input: {
  id?: string
  venue?: string
  homeTeam?: string
}): VerifiedStadium | null {
  if (input.id) {
    const byId = VERIFIED_STADIUMS.find((s) => s.id === input.id)
    if (byId) return byId
  }

  const venueLower = (input.venue ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

  if (venueLower.length >= 4) {
    for (const stadium of VERIFIED_STADIUMS) {
      if (stadium.venueAliases.some((alias) => venueLower.includes(alias))) {
        return stadium
      }
    }
  }

  const homeLower = (input.homeTeam ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

  if (homeLower.length >= 4) {
    for (const stadium of VERIFIED_STADIUMS) {
      if (stadium.clubs.some((club) => club.toLowerCase() === homeLower)) {
        return stadium
      }
    }
  }

  return null
}
