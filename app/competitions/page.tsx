import type { Metadata } from 'next'
import { CompetitionExplorer } from '@/components/world/competition-explorer'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import {
  WORLD_COMPETITIONS,
  getCoverageSummary,
  listCategories,
  listContinents,
} from '@/lib/world/directory'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Worldwide Competitions — directory, matchdays & coverage',
  description:
    'Search verified international tournaments, continental cups, national leagues, domestic cups and lower divisions organised by continent, country and matchday.',
}

export default function CompetitionsPage() {
  const coverage = getCoverageSummary()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] space-y-5 px-4 pt-4 pb-12 sm:px-6 lg:px-8 lg:pt-5">
        <section className="glass-lime-halo flex flex-col justify-between gap-5 rounded-[26px] p-5 sm:p-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
              Worldwide Competition Centre
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.04em] text-paper sm:text-4xl">
              {coverage.total} Verified Competitions
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-paper/65 sm:text-sm">
              Browse leagues, cups, and international tournaments across {coverage.continents} regions and {coverage.countries} countries with honest coverage labels.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:min-w-[280px]">
            <div className="rounded-2xl border border-white/12 bg-black/40 px-3 py-2.5">
              <p className="font-display text-xl font-extrabold text-lime tabular-nums">{coverage.complete}</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-paper/55">Complete</p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-black/40 px-3 py-2.5">
              <p className="font-display text-xl font-extrabold text-paper tabular-nums">{coverage.partial}</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-paper/55">Partial</p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-black/40 px-3 py-2.5">
              <p className="font-display text-xl font-extrabold text-paper tabular-nums">{coverage.total}</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-paper/55">Verified</p>
            </div>
          </div>
        </section>

        <div className="text-ink">
          <CompetitionExplorer
            competitions={WORLD_COMPETITIONS}
            coverage={coverage}
            continents={listContinents()}
            categories={listCategories()}
          />
        </div>

        <p className="text-center text-[11px] leading-relaxed text-paper/50">
          {coverage.sourceNote}
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
