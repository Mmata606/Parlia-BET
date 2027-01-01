import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How Parliabet handles browser preferences, public football data and external links.',
}

const SECTIONS = [
  {
    title: 'No account required',
    body: 'Parliabet does not require registration, passwords, email addresses, or payment details to browse fixtures, match reads, standings, or the ledger.',
  },
  {
    title: 'Local preferences only',
    body: 'Choices you make in Settings (header style, default league, market order, odds format and notification toggles) are stored solely in your own browser storage. You can reset them anytime from Settings.',
  },
  {
    title: 'External links and headlines',
    body: 'Headlines on The Wire link directly to third-party news outlets. Clearly labelled sponsored operator placements link to external sites that have their own privacy policies and terms.',
  },
  {
    title: 'Server operations',
    body: 'Basic technical caching keeps fixture cards fast and resilient during feed interruptions. We do not sell personal data or run invasive cross-site tracking profiles.',
  },
]

export default function PrivacyPage() {
  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1040px] px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="space-y-5 pb-8">
          <section className="glass-lime-halo rounded-[28px] p-6 text-paper sm:p-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              Privacy Policy
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.6rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
              Plain privacy. No gimmicks.
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-paper/75">
              We collect as little as possible so you can read the card privately.
            </p>
          </section>

          <section className="space-y-3 rounded-3xl border border-ink/10 bg-card p-6 text-ink paper-shadow sm:p-8">
            {SECTIONS.map((s) => (
              <div key={s.title} className="border-b border-ink/10 pb-4 last:border-b-0 last:pb-0">
                <h2 className="font-display text-lg font-extrabold tracking-[-0.025em] text-ink">
                  {s.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </div>
            ))}
            <div className="pt-3">
              <Link
                href="/settings"
                prefetch={false}
                className="text-xs font-bold text-ink underline underline-offset-2 hover:text-moss"
              >
                Clear local preferences in Settings
              </Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
