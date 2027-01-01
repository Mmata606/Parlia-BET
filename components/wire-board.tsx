'use client'

import { useMemo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { InsiderItem } from '@/lib/types'
import { cn } from '@/lib/utils'

export function WireBoard({ items }: { items: InsiderItem[] }) {
  const [selectedTag, setSelectedTag] = useState('all')

  const tagOptions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of items) {
      const label = item.tag || 'Report'
      counts.set(label, (counts.get(label) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [items])

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          selectedTag === 'all' ||
          (item.tag || 'Report').toLowerCase() === selectedTag.toLowerCase(),
      ),
    [items, selectedTag],
  )

  return (
    <div className="space-y-5">
      <section className="turf-stripes overflow-hidden rounded-[28px] bg-ink p-6 text-paper paper-shadow sm:p-8 lg:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
            The Wire
          </p>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/55">
            Google News RSS · Original sources linked
          </span>
        </div>
        <h1 className="mt-4 max-w-3xl text-balance font-display text-[clamp(2.3rem,5vw,4.1rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
          Headlines, as reported.
        </h1>
        <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-paper/70 sm:text-base">
          Transfer desks, injury whispers and talking points ordered by heat. The
          model prices table output and form — never unconfirmed chatter.
        </p>
      </section>

      <section className="rounded-3xl border border-ink/10 bg-card paper-shadow overflow-hidden">
        <div className="border-b border-ink/10 p-4 sm:p-6">
          <div
            role="group"
            aria-label="Filter wire stories"
            className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap"
          >
            <button
              type="button"
              aria-pressed={selectedTag === 'all'}
              onClick={() => setSelectedTag('all')}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selectedTag === 'all'
                  ? 'border-ink bg-ink text-lime'
                  : 'border-ink/12 bg-card text-ink/80 hover:bg-secondary',
              )}
            >
              All
              <span
                className={cn(
                  'font-mono text-[10px]',
                  selectedTag === 'all' ? 'text-lime/75' : 'text-muted-foreground',
                )}
              >
                {items.length}
              </span>
            </button>
            {tagOptions.map(([tag, count]) => {
              const active = selectedTag.toLowerCase() === tag.toLowerCase()
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedTag(tag)}
                  className={cn(
                    'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'border-ink bg-ink text-lime'
                      : 'border-ink/12 bg-card text-ink/80 hover:bg-secondary',
                  )}
                >
                  {tag}
                  <span
                    className={cn(
                      'font-mono text-[10px]',
                      active ? 'text-lime/75' : 'text-muted-foreground',
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {visible.length > 0 ? (
          <ul className="divide-y divide-ink/10">
            {visible.map((item) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block px-5 py-5 transition-colors hover:bg-secondary/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-lime">
                      {item.tag}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                      {item.source}
                    </span>
                    <span className="text-muted-foreground/50" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                      {item.timeLabel}
                    </span>
                    {item.coverage && item.coverage > 1 ? (
                      <>
                        <span className="text-muted-foreground/50" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-moss">
                          {item.coverage} outlets
                        </span>
                      </>
                    ) : null}
                  </div>
                  <h2 className="mt-2.5 text-pretty font-display text-[17px] font-bold leading-snug tracking-[-0.015em] text-ink decoration-2 underline-offset-4 group-hover:underline sm:text-[19px]">
                    {item.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </h2>
                  <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-moss group-hover:text-ink">
                    Read at {item.source}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-6 py-14 text-center text-sm text-muted-foreground">
            No headlines came back for this filter right now.
          </div>
        )}
      </section>
    </div>
  )
}
