import type { Metadata } from 'next'
import { WirePageShell } from '@/components/pni/wire-page-shell'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Squad Watch — Injuries, Suspensions & Lineups',
  description: 'Reported injuries, suspensions, confirmed lineups and managerial updates.',
}

export default async function WireSquadWatchPage() {
  return (
    <WirePageShell
      viewMode="squad-watch"
      eyebrow="Insider Wire · Squad Watch"
      title="Injuries, bans & lineups."
      description="Availability updates, confirmed starting lineups and managerial news matched to clubs and players with strict verification labels."
    />
  )
}
