import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { WatchBoard } from '@/components/watch/watch-board'
import { getWatchCatalogue } from '@/lib/watch/provider'

export const revalidate = 600

export const metadata: Metadata = {
  title: 'ParliaBet Watch — Authorised Highlights & Broadcasters',
  description:
    'Official football highlights, replays and verified links to FIFA+, UEFA.tv, SABC+, CAF and SuperSport.',
}

export default async function WatchPage() {
  const catalogue = await getWatchCatalogue()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="text-ink">
          <WatchBoard
            videos={catalogue.videos}
            broadcasters={catalogue.broadcasters}
            dataMode={catalogue.dataMode}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
