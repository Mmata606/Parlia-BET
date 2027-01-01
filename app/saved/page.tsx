'use client'

import Link from 'next/link'
import { Bookmark, Trash2 } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { formatKickoff, formatShortDate } from '@/lib/format'
import { useSavedMatches } from '@/lib/saved-matches'

export default function SavedMatchesPage() {
  const { items, hydrated, removeSaved, clearAll } = useSavedMatches()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[960px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
                <Bookmark aria-hidden="true" className="size-3.5" />
                Saved Matches
              </p>
              <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em]">
                Your watchlist ({hydrated ? items.length : 0})
              </h1>
              <p className="mt-1 text-xs text-paper/60">
                Stored locally on this device — zero account or cloud login required.
              </p>
            </div>
            {items.length > 0 ? (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-paper/15 bg-paper/[0.06] px-3.5 text-xs font-bold text-paper hover:border-coral hover:text-coral"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                Clear all
              </button>
            ) : null}
          </div>

          {!hydrated ? (
            <p className="mt-5 text-sm text-paper/60">Loading saved matches…</p>
          ) : items.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-paper/10 bg-black/25 p-8 text-center">
              <p className="text-sm font-semibold text-paper">No saved matches yet.</p>
              <p className="mt-1 text-xs text-paper/60">
                Open any match centre and tap <strong className="text-lime">Save match</strong> to pin it here.
              </p>
              <Link href="/fixtures" prefetch={false} className="mt-4 inline-flex h-9 items-center rounded-xl bg-lime px-4 text-xs font-extrabold text-ink">
                Browse Fixtures
              </Link>
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-paper/10 overflow-hidden rounded-2xl border border-paper/10 bg-black/25">
              {items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <Link href={`/match/${item.id}`} prefetch={false} className="min-w-0 flex-1 hover:text-lime">
                    <p className="truncate font-display text-sm font-extrabold text-paper">
                      {item.homeName} v {item.awayName}
                    </p>
                    <p className="font-mono text-[10.5px] text-paper/55">
                      {item.leagueShortName} · {formatShortDate(item.date.slice(0, 10))} {formatKickoff(item.date)} SAST
                    </p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeSaved(item.id)}
                    aria-label={`Remove ${item.homeName} vs ${item.awayName}`}
                    className="grid size-8 shrink-0 place-items-center rounded-lg border border-paper/12 text-paper/60 hover:border-coral hover:text-coral"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
