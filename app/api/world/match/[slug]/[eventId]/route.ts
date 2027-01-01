import { NextRequest, NextResponse } from 'next/server'
import { getWorldMatchAnalysis } from '@/lib/world/analysis'

export const runtime = 'nodejs'

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; eventId: string }> },
) {
  const { slug, eventId } = await context.params
  if (!/^[a-z0-9._-]+$/.test(slug) || !/^\d+$/.test(eventId)) {
    return NextResponse.json({ error: 'Invalid competition or fixture identifier.' }, { status: 400 })
  }

  const analysis = await getWorldMatchAnalysis(slug, eventId)
  if (!analysis) {
    return NextResponse.json(
      { error: 'Match analysis data is unavailable for this fixture.' },
      { status: 404 },
    )
  }

  return NextResponse.json(analysis)
}
