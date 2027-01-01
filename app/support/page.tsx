import type { Metadata } from 'next'
import Link from 'next/link'
import { HelpCircle } from 'lucide-react'
import { SupportTopicsCarousel } from '@/components/immersive/page-carousels'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Help & Support',
  description: 'Frequently asked questions about ParliaBet data feeds, player imagery, fair odds, and responsible play.',
}

const FAQS = [
  {
    q: 'Does ParliaBet require any API keys or paid accounts?',
    a: 'No. ParliaBet runs exclusively on free, public zero-key sources: ESPN Public Soccer API, OpenFootball, TheSportsDB public v1, Wikidata/Wikimedia Commons, MET Norway, Open-Meteo, and RSS news feeds.',
  },
  {
    q: 'Why do some players show a neutral silhouette instead of a photo?',
    a: 'ParliaBet never invents player photos or assigns another player’s face. A photograph is displayed only after strict identity verification on Wikimedia Commons or TheSportsDB.',
  },
  {
    q: 'Are Fair Odds bookmaker odds?',
    a: 'No. Fair odds are ParliaBet’s own model probabilities inverted (1 ÷ probability) with zero bookmaker margin.',
  },
  {
    q: 'Where are my saved matches and preferences stored?',
    a: 'Locally in your browser using localStorage. Clearing site data resets them.',
  },
]

export default function SupportPage() {
  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[960px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            <HelpCircle aria-hidden="true" className="size-3.5" />
            Help &amp; Support
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
            How ParliaBet works
          </h1>
          <div className="mt-5 space-y-3">
            {FAQS.map((item) => (
              <div key={item.q} className="rounded-2xl border border-paper/10 bg-black/25 p-4">
                <h2 className="font-display text-base font-extrabold text-paper">{item.q}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-paper/70">{item.a}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href="/methodology" prefetch={false} className="inline-flex h-9 items-center rounded-xl bg-lime px-4 text-xs font-extrabold text-ink">
              Read Methodology
            </Link>
            <Link href="/responsible-play" prefetch={false} className="inline-flex h-9 items-center rounded-xl border border-paper/15 bg-paper/[0.06] px-4 text-xs font-bold text-paper hover:border-lime/50 hover:text-lime">
              Responsible Play
            </Link>
          </div>
        </section>

        <div className="rounded-3xl bg-card p-1 text-ink">
          <SupportTopicsCarousel />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
