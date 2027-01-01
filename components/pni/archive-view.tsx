'use client'

import { useMemo, useState } from 'react'
import { ArrowUpRight, History, Search } from 'lucide-react'
import { NEWS_CATEGORY_LABELS, PNI_CATEGORIES, type NewsCategory, type SourceRegion, type VerificationStatus } from '@/lib/pni/types'
import { cn } from '@/lib/utils'
import { WireSubnav } from './wire-subnav'

type ArchiveRow = {
  id: string
  title: string
  publisher: string
  region: SourceRegion
  url: string
  publishedAt: string | null
  capturedAt: string
  category: NewsCategory
  categoryLabel: string
  verificationStatus: VerificationStatus
  teams: Array<{ id: string; name: string }>
}

export function ArchiveView({ items }: { items: ArchiveRow[] }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (q && !`${item.title} ${item.publisher} ${item.teams.map((t) => t.name).join(' ')}`.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [items, query, category])

  return (
    <div className="space-y-4">
      <section className="turf-stripes overflow-hidden rounded-3xl bg-ink p-5 text-paper paper-shadow sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
            Insider Wire · Archive
          </p>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-paper/65">
            <History aria-hidden="true" className="size-3 text-lime" />
            {items.length} indexed records
          </span>
        </div>
        <h1 className="mt-2.5 font-display text-[clamp(1.85rem,4.2vw,3.1rem)] font-extrabold leading-[0.96] tracking-[-0.05em]">
          Historical news log.
        </h1>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-paper/75 sm:text-sm">
          Headline metadata, publisher attribution and timestamps retained for transparency. Full articles remain at their original publishers.
        </p>
        <div className="mt-4">
          <WireSubnav />
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-ink/10 bg-card paper-shadow">
        <div className="flex flex-col gap-2 border-b border-ink/10 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search archived headlines or clubs…"
              className="h-9 w-full rounded-xl border border-ink/15 bg-secondary/40 pl-9 pr-3 text-xs text-ink placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <select
            aria-label="Filter archive category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-9 rounded-xl border border-ink/15 bg-card px-3 text-xs font-semibold text-ink"
          >
            <option value="all">All categories</option>
            {PNI_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {NEWS_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        {visible.length > 0 ? (
          <ul className="divide-y divide-ink/10">
            {visible.map((item) => (
              <li key={item.id} className="px-4 py-3.5 sm:px-6">
                <a
                  href={/^https?:\/\//i.test(item.url) ? item.url : '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block"
                >
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
                    <span className="rounded-full bg-ink px-2 py-0.5 text-lime">
                      {item.categoryLabel}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 font-medium',
                        item.verificationStatus === 'confirmed'
                          ? 'bg-lime text-ink'
                          : 'bg-secondary text-ink',
                      )}
                    >
                      {item.verificationStatus}
                    </span>
                    <span>{item.publisher}</span>
                    <span>·</span>
                    <span>
                      {item.publishedAt ? item.publishedAt.slice(0, 16).replace('T', ' ') + 'Z' : 'Date unlisted'}
                    </span>
                  </div>
                  <p className="mt-1.5 font-display text-[15px] font-bold leading-snug text-ink group-hover:underline">
                    {item.title}
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-moss">
                    Original source <ArrowUpRight aria-hidden="true" className="size-3" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            No archived headlines match yet. Records populate automatically as news refreshes.
          </div>
        )}
      </section>
    </div>
  )
}
