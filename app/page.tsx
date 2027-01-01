import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { DashboardClient } from '@/components/home/dashboard-client'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getMatchweek } from '@/lib/feed'
import { formatUpdatedAt } from '@/lib/format'

export const revalidate = 120

export default async function HomePage() {
  const matchweek = await getMatchweek()
  const latestHeadlines = matchweek.insiderWire.slice(0, 4)

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] space-y-4 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <DashboardClient
          fixtures={matchweek.fixtures}
          dates={matchweek.dates}
          leagues={matchweek.leagues}
          todayKey={matchweek.todayKey}
          defaultDateKey={matchweek.defaultDateKey}
          latestHeadlines={latestHeadlines}
          topPickId={matchweek.topPickId}
          generatedAtLabel={formatUpdatedAt(matchweek.generatedAt)}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-xs text-paper/55">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-lime" />
            <span>
              Probabilities, not guarantees. 18+ Play responsibly.
            </span>
          </span>
          <Link
            href="/responsible-play"
            prefetch={false}
            className="font-semibold text-paper/85 underline underline-offset-2 hover:text-lime"
          >
            Responsible play
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
