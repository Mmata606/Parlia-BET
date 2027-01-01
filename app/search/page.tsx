import type { Metadata } from 'next'
import { GlobalSearchClient } from '@/components/search/global-search-client'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Search — matches, players, clubs & news',
  description: 'Search across ParliaBet fixtures, active clubs, verified player profiles, worldwide competitions, and live headlines.',
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const params = await searchParams
  const initialQuery = typeof params.q === 'string' ? params.q.slice(0, 80) : ''

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <GlobalSearchClient initialQuery={initialQuery} />
      </main>
      <SiteFooter />
    </div>
  )
}
