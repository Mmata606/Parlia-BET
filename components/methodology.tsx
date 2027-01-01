import Link from 'next/link'
import { Gauge, Layers, Plus, ShieldCheck, Target } from 'lucide-react'

const STEPS = [
  {
    number: '01',
    title: 'Rate the teams',
    icon: Gauge,
    body: 'Every side gets attack and defence ratings from goals scored and conceded, points per game, home/away splits and recent five-game form.',
  },
  {
    number: '02',
    title: 'Find the goal line',
    icon: Target,
    body: 'Both team ratings meet with home advantage and a balance for low-scoring games to estimate expected goals and the most likely scorelines.',
  },
  {
    number: '03',
    title: 'Price the whole card',
    icon: Layers,
    body: 'One consistent score grid powers straight win, double chance, draw no bet, over/under, BTTS, team goals, first-half markets and correct scores.',
  },
  {
    number: '04',
    title: 'Apply the Plus 1 rule',
    icon: Plus,
    body: 'BTTS is checked first in every fixture. Clear 56% and it takes the Plus 1 slot. If not, the strongest secondary angle steps in — never repeating the banker.',
  },
]

export function Methodology() {
  return (
    <section
      id="model"
      aria-labelledby="model-title"
      className="scroll-mt-40 lg:scroll-mt-28"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="relative min-h-[320px] min-w-0 overflow-hidden rounded-3xl bg-ink lg:col-span-5">
          <img
            src="/images/stadium-night.png"
            alt="A floodlit football stadium and empty stands before a night match"
            width={1344}
            height={768}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-ink/10"
          />
          <div className="relative flex min-h-[320px] flex-col justify-end p-6 text-paper sm:p-8 lg:min-h-full">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              In plain English
            </p>
            <h2
              id="model-title"
              className="mt-3 max-w-md text-balance font-display text-4xl font-extrabold leading-[0.96] tracking-[-0.055em] sm:text-5xl"
            >
              The read behind the read.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-paper/80">
              No black box, no borrowed certainty. Every probability on the card
              turns current league output into clear numbers you can track.
            </p>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {STEPS.map((step) => {
            const Icon = step.icon
            return (
              <article
                key={step.number}
                className="flex flex-col rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground">
                    {step.number}
                  </span>
                  <span className="grid size-10 place-items-center rounded-full bg-secondary text-ink">
                    <Icon aria-hidden="true" className="size-[18px]" />
                  </span>
                </div>
                <h3 className="mt-7 font-display text-[22px] font-extrabold leading-none tracking-[-0.035em]">
                  {step.title}
                </h3>
                <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </article>
            )
          })}
        </div>
      </div>

      <div className="mt-4 grid gap-4 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="size-4 text-moss" />
            <h3 className="font-display text-sm font-bold tracking-tight">
              Ratings, not borrowed labels
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Team and player ratings are Parliabet&apos;s own, built from public
            season output. We never relabel third-party scores or invent missing
            stats.
          </p>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <Target aria-hidden="true" className="size-4 text-moss" />
            <h3 className="font-display text-sm font-bold tracking-tight">
              Pre-lineup view
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Late injuries, confirmed starting XIs, red cards and weather are not
            priced into the read. Always double-check team news before acting.
          </p>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <Plus aria-hidden="true" className="size-4 text-moss" />
            <h3 className="font-display text-sm font-bold tracking-tight">
              Every pick on the record
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            A 72% favourite still loses roughly three times in ten. We publish
            probabilities, not guarantees. 18+; always{' '}
            <Link href="/responsible-play" prefetch={false} className="font-semibold text-ink underline underline-offset-2">
              play responsibly
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  )
}
