import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { ArchiveView } from '@/components/pni/archive-view'
import { getPniArchive, getPniSnapshot } from '@/lib/pni/engine'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'News Archive — Insider Wire',
  description: 'Historical headline metadata archive with original publisher links.',
}

export default async function WireArchivePage() {
  // Ensure at least one refresh populates the archive on cold starts
  await getPniSnapshot()
  const items = getPniArchive({ limit: 120 })

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-3 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        <ArchiveView items={items} />
      </main>
      <SiteFooter />
    </>
  )
}
