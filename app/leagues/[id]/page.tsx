import { redirect } from 'next/navigation'

export default async function LeagueDetailRedirect({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/competitions/${encodeURIComponent(id)}`)
}
