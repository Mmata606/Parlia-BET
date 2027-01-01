import type { Metadata } from 'next'
import Link from 'next/link'
import { Info } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'About ParliaBet',
  description: 'About ParliaBet’s zero-key open football analytics platform, prediction principles, and player intelligence architecture.',
}

export default function AboutPage() {
  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[920px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-8">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            <Info aria-hidden="true" className="size-3.5" />
            About ParliaBet
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            Honest football intelligence.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-paper/75">
            ParliaBet is an independent football matchday desk focused on clear probabilities, verified player imagery, South African and international news intelligence, and zero hidden subscriptions.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { title: 'Zero-key public feeds', desc: 'ESPN Public Soccer API, OpenFootball JSON archives, TheSportsDB public v1, Wikimedia Commons, MET Norway, Open-Meteo, and RSS news.' },
              { title: 'Transparent probabilities', desc: 'Goal and result projections built from historical league output and calibrated with chronological walk-forward validation.' },
              { title: 'Authentic player photos', desc: 'Strict canonical identity matching with neutral silhouettes whenever no verified licensed photograph exists.' },
              { title: '18+ Responsible Play', desc: 'ParliaBet publishes analytical probabilities — never guarantees or real-money wagering.' },
            ].map((card) => (
              <div key={card.title} className="rounded-2xl border border-paper/10 bg-black/25 p-4">
                <h2 className="font-display text-base font-extrabold text-lime">{card.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-paper/70">{card.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/performance" prefetch={false} className="inline-flex h-9 items-center rounded-xl bg-lime px-4 text-xs font-extrabold text-ink">
              View Performance
            </Link>
            <Link href="/methodology" prefetch={false} className="inline-flex h-9 items-center rounded-xl border border-paper/15 bg-paper/[0.06] px-4 text-xs font-bold text-paper hover:border-lime/50 hover:text-lime">
              Methodology
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
