import { NextRequest, NextResponse } from 'next/server'
import { getWatchCatalogue } from '@/lib/watch/provider'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams
  const channel = sp.get('channel')?.toLowerCase().slice(0, 60) ?? 'all'
  const region = sp.get('region')?.toLowerCase().slice(0, 20) ?? 'all'
  const q = sp.get('q')?.toLowerCase().slice(0, 100) ?? ''

  const catalogue = await getWatchCatalogue()
  const videos = catalogue.videos.filter((v) => {
    if (channel !== 'all' && v.channelName.toLowerCase() !== channel) return false
    if (region !== 'all' && v.region !== region) return false
    if (q && !`${v.title} ${v.channelName} ${v.competitionTag}`.toLowerCase().includes(q)) return false
    return true
  })

  return NextResponse.json(
    {
      generatedAt: catalogue.generatedAt,
      dataMode: catalogue.dataMode,
      videos,
      broadcasters: catalogue.broadcasters,
    },
    { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200' } },
  )
}
