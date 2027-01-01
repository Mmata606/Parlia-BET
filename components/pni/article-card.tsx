'use client'

import { ArrowUpRight, Bookmark, Check, ShieldAlert } from 'lucide-react'
import type { PniArticle, VerificationStatus } from '@/lib/pni/types'
import { cn } from '@/lib/utils'

function verificationBadgeStyle(status: VerificationStatus): string {
  switch (status) {
    case 'confirmed':
      return 'bg-lime text-ink'
    case 'reported':
      return 'bg-secondary text-ink'
    case 'rumour':
      return 'bg-amber/45 text-ink'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

function verificationLabel(status: VerificationStatus): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmed'
    case 'reported':
      return 'Reported'
    case 'rumour':
      return 'Rumour'
    default:
      return 'Unverified'
  }
}

function safeHref(url: string): string {
  return /^https?:\/\//i.test(url) ? url : '#'
}

export function PniArticleCard({
  article,
  saved,
  onToggleSave,
  onSelectTeam,
  compact = false,
}: {
  article: PniArticle
  saved?: boolean
  onToggleSave?: (article: PniArticle) => void
  onSelectTeam?: (teamName: string) => void
  compact?: boolean
}) {
  const href = safeHref(article.url)

  return (
    <article className={cn('group px-4 py-4 transition-colors hover:bg-secondary/45 sm:px-6', compact && 'px-4 py-3.5')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {article.breaking ? (
              <span className="rounded-full bg-coral px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-paper">
                Breaking
              </span>
            ) : null}
            <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-lime">
              {article.categoryLabel}
            </span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.08em]',
                verificationBadgeStyle(article.verificationStatus),
              )}
            >
              {verificationLabel(article.verificationStatus)}
            </span>
            {article.region === 'south-africa' ? (
              <span className="rounded-full border border-moss/30 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-moss">
                SA
              </span>
            ) : article.region === 'africa' ? (
              <span className="rounded-full border border-moss/30 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-moss">
                Africa
              </span>
            ) : null}
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
              {article.publisher}
            </span>
            <span className="text-muted-foreground/45" aria-hidden="true">·</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
              {article.timeLabel}
            </span>
            {article.independentSourceCount > 1 ? (
              <>
                <span className="text-muted-foreground/45" aria-hidden="true">·</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-moss">
                  {article.independentSourceCount} independent sources
                </span>
              </>
            ) : null}
            {article.isSyndicatedCopy ? (
              <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.06em] text-muted-foreground">
                <ShieldAlert aria-hidden="true" className="size-3" />
                Syndicated
              </span>
            ) : null}
          </div>

          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <h3 className={cn(
              'text-pretty font-display font-bold leading-snug tracking-[-0.015em] text-ink decoration-2 underline-offset-4 group-hover:underline',
              compact ? 'text-[15px]' : 'text-[17px] sm:text-[18px]',
            )}>
              {article.title}
              <span className="sr-only"> (opens original source in a new tab)</span>
            </h3>
          </a>

          {!compact && article.excerpt ? (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
              {article.excerpt}
            </p>
          ) : null}

          {article.teams.length > 0 || article.competitions.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {article.teams.slice(0, 4).map((team) =>
                onSelectTeam ? (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => onSelectTeam(team.name)}
                    className="rounded-md bg-secondary/75 px-2 py-0.5 text-[10px] font-semibold text-ink hover:bg-lime/40"
                  >
                    {team.name}
                  </button>
                ) : (
                  <span
                    key={team.id}
                    className="rounded-md bg-secondary/75 px-2 py-0.5 text-[10px] font-semibold text-ink"
                  >
                    {team.name}
                  </span>
                ),
              )}
              {article.competitions.slice(0, 2).map((comp) => (
                <span
                  key={comp.id}
                  className="rounded-md border border-ink/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-muted-foreground"
                >
                  {comp.name}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-moss hover:text-ink"
            >
              Read at {article.publisher}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>
            {article.relatedSources.length > 0 ? (
              <span className="font-mono text-[10px] text-muted-foreground">
                Also:{' '}
                {article.relatedSources.slice(0, 2).map((rel, idx) => (
                  <span key={`${rel.url}-${idx}`}>
                    {idx > 0 ? ', ' : ''}
                    <a
                      href={safeHref(rel.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-ink/25 underline-offset-2 hover:text-ink"
                    >
                      {rel.publisher}
                    </a>
                  </span>
                ))}
              </span>
            ) : null}
          </div>
        </div>

        {onToggleSave ? (
          <button
            type="button"
            onClick={() => onToggleSave(article)}
            aria-label={saved ? 'Remove from saved articles' : 'Save article'}
            aria-pressed={Boolean(saved)}
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              saved
                ? 'border-ink bg-ink text-lime'
                : 'border-ink/15 bg-card text-ink/70 hover:bg-secondary',
            )}
          >
            {saved ? (
              <Check aria-hidden="true" className="size-3.5" />
            ) : (
              <Bookmark aria-hidden="true" className="size-3.5" />
            )}
          </button>
        ) : null}
      </div>
    </article>
  )
}
