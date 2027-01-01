import { NextResponse } from 'next/server'
import { resolveBestPlayerMedia } from '@/lib/players/sources'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const name = (searchParams.get('name') ?? '').trim().slice(0, 80)
  const club = (searchParams.get('club') ?? '').trim().slice(0, 80) || undefined

  if (!name || name.length < 2) {
    return NextResponse.json({ error: 'Missing player name.' }, { status: 400 })
  }

  const media = await resolveBestPlayerMedia(name, club)
  return NextResponse.json(
    {
      name,
      image: media.image,
      preferredFoot: media.preferredFoot,
      heightCm: media.heightCm,
      wikidataId: media.wikidataId,
      theSportsDbId: media.theSportsDbId,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=86400',
      },
    },
  )
}
