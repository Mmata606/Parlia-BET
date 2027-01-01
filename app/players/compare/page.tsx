import type { Metadata } from 'next'
import { PlayerCompareClient } from '@/components/players/player-compare-client'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getPlayersDirectory } from '@/lib/players/directory'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Compare Players — side-by-side verified profiles',
  description:
    'Interactive side-by-side football player comparison with verified imagery, physical attributes, and comparison charts.',
}

export default async function ComparePlayersPage() {
  const { players } = await getPlayersDirectory()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <PlayerCompareClient players={players} />
      </main>
      <SiteFooter />
    </div>
  )
}
