import type { Metadata } from 'next'
import { HowItWorksAccordion } from '@/components/how-it-works-accordion'
import { BrandFeatureBadge } from '@/components/immersive/brand-badge'
import { SupportTopicsCarousel } from '@/components/immersive/page-carousels'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'How The Read Works',
  description:
    'Step-by-step guide to how Parliabet rates teams, builds expected goal lines, prices the whole card and applies the 56% Plus 1 rule.',
}

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
        <div className="space-y-5">
          <section className="glass-card-lime overflow-hidden rounded-[28px] p-6 text-ink sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/70">
                How The Read Works
              </p>
              <BrandFeatureBadge feature="intelligence" tone="light" />
            </div>
            <h1 className="mt-3 max-w-3xl text-balance font-display text-[clamp(2.2rem,5vw,4rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
              Four steps. One consistent score grid.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/80 sm:text-base">
              Tap any section below to see how raw league fixtures turn into
              probabilities, Bankers and Plus 1 angles.
            </p>
          </section>

          <SupportTopicsCarousel />

          <HowItWorksAccordion />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
