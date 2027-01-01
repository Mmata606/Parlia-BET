import type { Metadata } from 'next'
import Link from 'next/link'
import { Methodology } from '@/components/methodology'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Methodology — how Parliabet reads every match',
  description:
    'Plain-English guide to how Parliabet rates teams, finds the goal line, prices the whole card, applies the 56% BTTS Plus 1 rule and tracks every pick on the record.',
}

const PRINCIPLES = [
  {
    title: 'One score grid per match',
    body: 'Every market shown on a match page — straight win, draw no bet, goals, both teams to score, correct scores and team totals — comes from the exact same underlying goal forecast so the numbers never contradict each other.',
  },
  {
    title: 'Fair odds, no margin',
    body: 'When Parliabet shows a decimal or fractional price, it is simply 1 ÷ probability. There is no bookmaker margin built into our numbers, so you can compare them clearly against prices you see elsewhere.',
  },
  {
    title: 'Plus 1 checked consistently',
    body: 'We check Both Teams To Score (Yes) first on every fixture. If it clears 56%, it takes the Plus 1 slot. Otherwise, the strongest non-conflicting secondary angle steps in. It never duplicates the Banker.',
  },
  {
    title: 'Every pick tracked openly',
    body: 'Both the Banker and Plus 1 are logged at a flat one-unit stake before kickoff and graded against the final score once the whistle blows — wins and losses alike.',
  },
]

export default function MethodologyPage() {
  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-10 sm:px-6 lg:px-8 lg:pt-5">
          <div className="glass-lime-halo rounded-[28px] p-6 text-paper sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                Methodology
              </p>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/60">
                Plain English · 18+ · Play responsibly
              </span>
            </div>
            <h1 className="mt-5 max-w-3xl text-balance font-display text-[clamp(2.3rem,5vw,4.2rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
              How we read the matchday.
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-paper/75 sm:text-base">
              How we rate teams, find the goal line, price the whole card, apply
              the Plus 1 rule (BTTS 56% first), and track every pick on the
              record — with zero jargon and zero hidden guarantees.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/card"
                prefetch={false}
                className="inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-xs font-bold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper"
              >
                Open The Card
              </Link>
              <Link
                href="/performance"
                prefetch={false}
                className="inline-flex items-center gap-2 rounded-full border border-paper/20 px-4 py-2 text-xs font-bold text-paper transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
              >
                View Performance
              </Link>
            </div>
          </div>

          <div className="mt-6 text-ink">
            <Methodology />
          </div>

          <section className="mt-6 pb-8">
            <div className="rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Our promise
              </p>
              <h2 className="mt-1.5 font-display text-[24px] font-extrabold leading-none tracking-[-0.045em] text-ink">
                Four rules we stick to
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                {PRINCIPLES.map((item) => (
                  <article key={item.title} className="rounded-2xl bg-secondary/60 p-4 sm:p-5">
                    <h3 className="font-display text-lg font-extrabold tracking-[-0.025em] text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                  </article>
                ))}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
                Fixtures, standings and player statistics come from public football
                data feeds. Sponsored operator links are always labelled and never
                change any probability or pick.{' '}
                <Link href="/responsible-play" prefetch={false} className="font-semibold text-ink underline underline-offset-2 hover:text-moss">
                  Responsible play information
                </Link>
                .
              </p>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
