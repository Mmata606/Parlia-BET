import { NextRequest, NextResponse } from 'next/server'
import { getCompetitionDetail } from '@/lib/world/fixtures'

export const runtime = 'nodejs'

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params
  if (!slug || !/^[a-z0-9._-]+$/.test(slug)) {
    return NextResponse.json({ error: 'Invalid competition identifier.' }, { status: 400 })
  }

  const detail = await getCompetitionDetail(slug)
  if (!detail) {
    return NextResponse.json({ error: 'Competition not found in verified directory.' }, { status: 404 })
  }

  return NextResponse.json(detail)
}
