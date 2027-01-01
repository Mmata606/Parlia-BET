import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { PniArticle } from '@/lib/pni/types'
import { PniArticleCard } from './article-card'

export function EntityNewsSection({
  articles,
  eyebrow,
  title,
  emptyText,
  id,
}: {
  articles: PniArticle[]
  eyebrow: string
  title: string
  emptyText: string
  id?: string
}) {
  return (
    <section
      id={id}
      className="overflow-hidden rounded-3xl border border-ink/10 bg-card paper-shadow"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 px-5 py-4 sm:px-6">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {eyebrow}
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold leading-none tracking-[-0.04em] text-ink">
            {title}
          </h2>
        </div>
        <Link
          href="/wire"
          prefetch={false}
          className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-secondary"
        >
          Insider Wire
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>

      {articles.length > 0 ? (
        <div className="divide-y divide-ink/10">
          {articles.map((article) => (
            <PniArticleCard key={article.id} article={article} compact />
          ))}
        </div>
      ) : (
        <div className="px-5 py-8 text-xs leading-relaxed text-muted-foreground sm:px-6">
          {emptyText}
        </div>
      )}

      <div className="bg-secondary/60 px-5 py-3 text-[11px] text-muted-foreground sm:px-6">
        <span className="font-semibold text-ink">Read note:</span> Headlines and
        reports are linked to their original publishers for context only.
        Unconfirmed rumours never adjust match probabilities.
      </div>
    </section>
  )
}
