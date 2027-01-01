import type { Metadata } from 'next'
import { FeaturedPlusOneCarousel } from '@/components/immersive/page-carousels'
import { PlusOneBoard } from '@/components/plus-one-board'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getMatchweek } from '@/lib/feed'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Plus 1 — the second angle',
  description:
    'Every Plus 1 secondary angle on the Parliabet card, sorted by model probability with market filters and the 56% BTTS rule explainer.',
}

export default async function PlusOnePage() {
  const matchweek = await getMatchweek()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="page-enter mx-auto max-w-[1440px] space-y-4 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <FeaturedPlusOneCarousel
          fixtures={[...matchweek.fixtures].sort(
            (a, b) => b.prediction.plusOne.probability - a.prediction.plusOne.probability,
          )}
        />
        <div className="text-ink">
          <PlusOneBoard fixtures={matchweek.fixtures} />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
