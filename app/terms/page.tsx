import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'Terms governing use of Parliabet football probabilities, editorial reads and external links.',
}

const TERMS = [
  {
    title: 'Informational use only',
    body: 'Parliabet provides football statistics, model-estimated probabilities and editorial analysis for informational and entertainment purposes only. Nothing published on this site is financial advice, betting advice, or a guarantee of any result.',
  },
  {
    title: 'No wagering or payments',
    body: 'Parliabet is not a bookmaker or gambling operator. We do not accept stakes, process payments, hold funds, or settle real-money bets.',
  },
  {
    title: 'Eligibility (18+)',
    body: 'You must be at least 18 years old (or the legal gambling age in your jurisdiction, if higher) to view betting-related odds analysis and sponsored operator links.',
  },
  {
    title: 'Sponsored placements',
    body: 'Operator app placements are clearly marked as Sponsored. Sponsorship never alters team ratings, match probabilities, Banker selections, or Plus 1 rules.',
  },
  {
    title: 'Data availability',
    body: 'Match schedules, scores and standings rely on public football data feeds and may occasionally be delayed, cached, or unavailable. Always verify match details and team sheets before making decisions.',
  },
]

export default function TermsPage() {
  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1040px] px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="space-y-5 pb-8">
          <section className="glass-lime-halo rounded-[28px] p-6 text-paper sm:p-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              Terms of Use
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.6rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
              Clear ground rules.
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-paper/75">
              By using Parliabet, you agree to the terms below.
            </p>
          </section>

          <section className="space-y-3 rounded-3xl border border-ink/10 bg-card p-6 text-ink paper-shadow sm:p-8">
            {TERMS.map((t) => (
              <div key={t.title} className="border-b border-ink/10 pb-4 last:border-b-0 last:pb-0">
                <h2 className="font-display text-lg font-extrabold tracking-[-0.025em] text-ink">
                  {t.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {t.body}
                </p>
              </div>
            ))}
            <div className="flex flex-wrap gap-4 pt-3 text-xs font-bold text-ink">
              <Link href="/responsible-play" prefetch={false} className="underline underline-offset-2 hover:text-moss">
                Responsible Play
              </Link>
              <Link href="/privacy" prefetch={false} className="underline underline-offset-2 hover:text-moss">
                Privacy Policy
              </Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
