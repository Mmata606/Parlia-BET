import { redirect } from 'next/navigation'
import { getMatchweek } from '@/lib/feed'

export default async function TeamResolverPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const decoded = decodeURIComponent(id).toLowerCase()
  const matchweek = await getMatchweek()
  for (const fx of matchweek.fixtures) {
    for (const side of [fx.home, fx.away]) {
      if (side.id.toLowerCase() === decoded || side.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === decoded) {
        redirect(`/team/${fx.leagueSlug}/${side.id}`)
      }
    }
  }
  redirect('/teams')
}
