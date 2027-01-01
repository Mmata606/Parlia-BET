'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const SECTIONS = [
  {
    id: 'rate-teams',
    step: '01',
    title: 'Rate the teams',
    summary: 'Attack, defence, venue splits and recent form turned into clear team strengths.',
    body: [
      'Every side is measured using real league scoring and conceding records split by home and away venues. A side that scores freely at home and shuts games down away carries different ratings depending on where the match is played.',
      'Recent five-match form and squad strength refine those baselines without letting one freak result rewrite a full season.',
    ],
  },
  {
    id: 'goal-line',
    step: '02',
    title: 'Find the goal line',
    summary: 'Expected goals for both sides with home advantage and balanced low-score odds.',
    body: [
      'We pair each team’s attacking rate against the opponent’s defensive record, adjusted for home advantage and league scoring tempo, to estimate expected goals for both clubs.',
      'Those expectations populate a full score grid balanced so realistic scorelines like 0–0, 1–0, 0–1 and 1–1 reflect how real football plays out.',
    ],
  },
  {
    id: 'price-card',
    step: '03',
    title: 'Price the whole card',
    summary: '25 markets derived from one consistent score grid — zero hidden margin.',
    body: [
      'Adding up the cells of the score grid gives coherent probabilities for 1X2, Draw No Bet, Double Chance, Over/Under goal lines, Both Teams To Score, Correct Score and team totals.',
      'Every decimal or fractional price shown on Parliabet is simply 1 ÷ probability — a fair price with no bookmaker margin added.',
    ],
  },
  {
    id: 'plus-one-rule',
    step: '04',
    title: 'Apply the Plus 1 rule',
    summary: 'One disciplined second angle per match, starting with the 56% BTTS threshold.',
    body: [
      'After the straight-result Banker is selected, we always check Both Teams To Score (Yes) first. If BTTS clears 56%, it takes the Plus 1 slot automatically.',
      'When BTTS falls below 56%, the rule selects the strongest non-conflicting secondary angle (such as Over 1.5, Over 2.5, Under 3.5 or a team goal line). The Plus 1 never duplicates the Banker.',
    ],
  },
  {
    id: 'on-the-record',
    step: '05',
    title: 'Track every pick on the record',
    summary: 'Every Banker and Plus 1 is graded against the final score at a flat one-unit stake.',
    body: [
      'Open picks show the fair price before kickoff. Once a match ends, the pick settles automatically against the final scoreline so you can review wins, losses, hit rate and unit return openly.',
      'Football is unpredictable — even strong favourites lose regularly. Use the record to understand probabilities, never as a promise.',
    ],
  },
]

export function HowItWorksAccordion() {
  const [openId, setOpenId] = useState<string>('rate-teams')

  return (
    <div className="space-y-3">
      {SECTIONS.map((section) => {
        const isOpen = openId === section.id
        return (
          <div
            key={section.id}
            className="overflow-hidden rounded-3xl border border-ink/10 bg-card paper-shadow"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? '' : section.id)}
              className="flex w-full items-start justify-between gap-4 px-5 py-5 text-left transition-colors hover:bg-secondary/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
            >
              <div className="flex min-w-0 items-start gap-4">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink font-mono text-xs font-medium text-lime">
                  {section.step}
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-2xl">
                    {section.title}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {section.summary}
                  </p>
                </div>
              </div>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'mt-1.5 size-5 shrink-0 text-ink/60 transition-transform',
                  isOpen && 'rotate-180 text-ink',
                )}
              />
            </button>

            {isOpen ? (
              <div className="border-t border-ink/10 bg-secondary/35 px-5 py-5 text-sm leading-relaxed text-ink/80 sm:px-6">
                <div className="max-w-3xl space-y-3 sm:pl-[52px]">
                  {section.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )
      })}

      <div className="rounded-3xl border border-ink/10 bg-ink p-6 text-paper paper-shadow">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
          See it in action
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/75">
          Check today&apos;s fixture reads or browse the live tracked record across
          every Banker and Plus 1 pick.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link
            href="/card"
            prefetch={false}
            className="inline-flex h-10 items-center rounded-full bg-lime px-4 text-xs font-bold text-ink"
          >
            Open The Card
          </Link>
          <Link
            href="/performance"
            prefetch={false}
            className="inline-flex h-10 items-center rounded-full border border-paper/20 px-4 text-xs font-bold text-paper hover:bg-paper hover:text-ink"
          >
            View Performance
          </Link>
        </div>
      </div>
    </div>
  )
}
