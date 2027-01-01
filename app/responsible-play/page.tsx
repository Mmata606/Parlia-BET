import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Responsible Play — 18+ limits & support',
  description:
    'Parliabet promotes informed, responsible football analysis. Learn about setting limits, recognizing risk and finding independent support.',
}

const RULES = [
  {
    title: '18+ only',
    body: 'Football betting and matchday odds content are strictly for adults aged 18 and over. If you are under 18, please leave this section.',
  },
  {
    title: 'Probabilities are never promises',
    body: 'Even a strong favourite loses roughly three times in ten. Treat every Banker and Plus 1 read as a guide to probability — never a guaranteed return.',
  },
  {
    title: 'Set limits before kickoff',
    body: 'Decide your budget and time limit before placing any wager with a licensed operator. Never chase losses or stake money needed for bills, food, or essentials.',
  },
  {
    title: 'Use licensed operators only',
    body: 'Parliabet does not accept wagers, take deposits, or run betting accounts. Always verify that any operator you use is licensed and regulated in your region.',
  },
]

export default function ResponsiblePlayPage() {
  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1040px] px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="space-y-5 pb-8 text-ink">
          <section className="glass-lime-halo rounded-[28px] p-6 text-paper sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                Responsible Play
              </p>
              <span className="rounded-full bg-lime px-2.5 py-0.5 font-mono text-[10px] font-medium text-ink">
                18+
              </span>
            </div>
            <h1 className="mt-4 max-w-2xl text-balance font-display text-[clamp(2.2rem,5vw,3.8rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
              Keep the game fun and in control.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-paper/75 sm:text-base">
              Parliabet publishes probabilities and editorial football analysis —
              never guarantees or real-money betting accounts.
            </p>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {RULES.map((item, index) => (
              <div
                key={item.title}
                className="rounded-3xl border border-ink/10 bg-card p-6 paper-shadow"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-ink font-mono text-xs font-medium text-lime">
                  0{index + 1}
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

          <section className="rounded-3xl border border-ink/10 bg-lime p-6 text-ink paper-shadow sm:p-8">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-lime">
                <ShieldCheck aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-[-0.04em]">
                  Need a break or independent support?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink/80">
                  If betting stops feeling enjoyable or you are spending more than
                  you planned, pause and speak to someone confidentially:
                </p>
                <ul className="mt-3 space-y-1.5 text-sm font-medium text-ink">
                  <li>• South Africa — National Responsible Gambling Programme: 0800 006 008 (WhatsApp HELP to 076 675 0710)</li>
                  <li>• United Kingdom — GamCare / National Gambling Helpline: 0808 8020 133</li>
                  <li>• International — Gambling Therapy (free global online support)</li>
                </ul>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Link
                    href="/card"
                    prefetch={false}
                    className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-xs font-bold text-lime"
                  >
                    Back to The Card
                  </Link>
                  <Link
                    href="/settings"
                    prefetch={false}
                    className="inline-flex h-10 items-center rounded-full border border-ink/25 px-5 text-xs font-bold text-ink hover:bg-ink hover:text-paper"
                  >
                    Manage preferences
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
