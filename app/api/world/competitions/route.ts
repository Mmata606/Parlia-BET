import { NextRequest, NextResponse } from 'next/server'
import {
  filterCompetitions,
  getCoverageSummary,
  groupCompetitionsByHierarchy,
  listCategories,
  listContinents,
  listCountries,
} from '@/lib/world/directory'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const query = searchParams.get('q')?.slice(0, 80) ?? undefined
  const continent = searchParams.get('continent')?.slice(0, 40) ?? undefined
  const country = searchParams.get('country')?.slice(0, 50) ?? undefined
  const category = searchParams.get('category')?.slice(0, 40) ?? undefined
  const alphabetical = searchParams.get('sort') === 'az'

  const competitions = filterCompetitions({
    query,
    continent,
    country,
    category,
    alphabetical,
  })

  return NextResponse.json({
    coverage: getCoverageSummary(),
    facets: {
      continents: listContinents(),
      countries: listCountries(continent && continent !== 'all' ? continent : undefined),
      categories: listCategories(),
    },
    count: competitions.length,
    competitions,
    hierarchy: groupCompetitionsByHierarchy(competitions),
  })
}
