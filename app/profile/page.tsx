'use client'

import Link from 'next/link'
import { Bookmark, Settings, Ticket, User } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { useSavedMatches } from '@/lib/saved-matches'
import { useAppSettings } from '@/lib/settings'

export default function ProfilePage() {
  const { settings } = useAppSettings()
  const { items } = useSavedMatches()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[900px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-14 place-items-center rounded-2xl bg-lime text-ink">
              <User aria-hidden="true" className="size-7" />
            </span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
                Local Workspace Profile
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
                ParliaBet Reader
              </h1>
              <p className="text-xs text-paper/60">
                Private device-only workspace — zero login or tracking required.
              </p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-paper/10 bg-black/25 p-3.5">
              <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/50">Visual mode</dt>
              <dd className="mt-1 font-display text-base font-extrabold capitalize text-paper">{settings.visualMode}</dd>
            </div>
            <div className="rounded-2xl border border-paper/10 bg-black/25 p-3.5">
              <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/50">Odds format</dt>
              <dd className="mt-1 font-display text-base font-extrabold capitalize text-paper">{settings.oddsFormat}</dd>
            </div>
            <div className="rounded-2xl border border-paper/10 bg-black/25 p-3.5">
              <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/50">Saved matches</dt>
              <dd className="mt-1 font-display text-base font-extrabold tabular-nums text-lime">{items.length}</dd>
            </div>
            <div className="rounded-2xl border border-paper/10 bg-black/25 p-3.5">
              <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/50">Low-data mode</dt>
              <dd className="mt-1 font-display text-base font-extrabold text-paper">{settings.lowDataMode ? 'On' : 'Off'}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href="/saved" prefetch={false} className="inline-flex h-10 items-center gap-2 rounded-xl bg-lime px-4 text-xs font-extrabold text-ink">
              <Bookmark aria-hidden="true" className="size-4" />
              Saved matches
            </Link>
            <Link href="/my-bets" prefetch={false} className="inline-flex h-10 items-center gap-2 rounded-xl border border-paper/15 bg-paper/[0.06] px-4 text-xs font-bold text-paper hover:border-lime/50 hover:text-lime">
              <Ticket aria-hidden="true" className="size-4" />
              My Bets ledger
            </Link>
            <Link href="/settings" prefetch={false} className="inline-flex h-10 items-center gap-2 rounded-xl border border-paper/15 bg-paper/[0.06] px-4 text-xs font-bold text-paper hover:border-lime/50 hover:text-lime">
              <Settings aria-hidden="true" className="size-4" />
              Settings
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
