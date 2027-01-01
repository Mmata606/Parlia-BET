import type { Metadata } from 'next'
import { PlayersDirectoryClient } from '@/components/players/players-directory-client'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getPlayersDirectory } from '@/lib/players/directory'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Players — verified photographs & profiles',
  description:
    'Searchable directory of international and South African Premiership football players with verified real imagery, attributes, and side-by-side comparison.',
}

export default async function PlayersPage() {
  const { players, coverage, providers } = await getPlayersDirectory()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <PlayersDirectoryClient
          players={players}
          coverage={coverage}
          providers={providers}
        />
      </main>
      <SiteFooter />
    </div>
  )
}
