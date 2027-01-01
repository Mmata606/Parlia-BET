import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Take The Card With You — responsible operator guide',
  description:
    'How to read Parliabet fair odds alongside licensed operators responsibly. No real-money wagering, deposits or payment tracking on Parliabet.',
}

const CHECKLIST = [
  {
    title: 'Check the licence first',
    body: 'Only ever use operators licensed and regulated in your jurisdiction (for example, South African provincial gambling boards if playing from SA).',
  },
  {
    title: 'Compare against fair odds',
    body: 'Parliabet shows zero-margin probabilities (1 ÷ probability). Licensed bookmakers add margin — never mistake a shorter price for a safer outcome.',
  },
  {
    title: 'Set hard deposit and time limits',
    body: 'Before kickoff, decide the maximum amount and time you are prepared to spend. Stop when you hit either limit.',
  },
  {
    title: 'Keep Parliabet strictly informational',
    body: 'Parliabet does not accept wagers, hold funds, connect to payment gateways, or guarantee outcomes. Every pick is published for analysis and tracking.',
  },
]

export default function BookmakersPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
        <div className="space-y-5">
          <section className="turf-stripes overflow-hidden rounded-[28px] bg-ink p-6 text-paper paper-shadow sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                Take The Card With You
              </p>
              <span className="rounded-full border border-lime/40 bg-lime px-2.5 py-0.5 font-mono text-[10px] font-medium text-ink">
                18+ · Informational only
              </span>
            </div>
            <h1 className="mt-4 max-w-3xl text-balance font-display text-[clamp(2.2rem,5vw,4rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
              Fair probabilities here. Your choice outside.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-paper/70 sm:text-base">
              Parliabet is an independent analytics desk — we never take bets,
              process payments, or push affiliate odds. Use this checklist when
              comparing the card with licensed operators.
            </p>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {CHECKLIST.map((item, idx) => (
              <div
                key={item.title}
                className="rounded-3xl border border-ink/10 bg-card p-6 paper-shadow"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-ink font-mono text-xs font-medium text-lime">
                  0{idx + 1}
                </span>
                <h2 className="mt-4 font-display text-xl font-extrabold tracking-[-0.03em] text-ink">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-3xl border border-ink/15 bg-lime p-6 text-ink paper-shadow sm:p-8">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-lime">
                <ShieldCheck aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-[-0.04em]">
                  Responsible play always comes first.
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/80">
                  Models carry uncertainty — even high-probability Bankers lose
                  regularly. Never chase losses or stake money you need for
                  essentials. If gambling stops feeling like entertainment, take
                  a break and seek independent support in your region.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Link
                    href="/card"
                    prefetch={false}
                    className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-xs font-bold text-lime"
                  >
                    Open The Card
                  </Link>
                  <Link
                    href="/settings#responsible"
                    prefetch={false}
                    className="inline-flex h-10 items-center rounded-full border border-ink/25 px-5 text-xs font-bold text-ink hover:bg-ink hover:text-paper"
                  >
                    Responsible Play settings
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
