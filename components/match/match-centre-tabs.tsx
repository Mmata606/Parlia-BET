'use client'

import { useState, type ReactNode } from 'react'
import {
  Activity,
  BarChart3,
  LayoutGrid,
  Newspaper,
  Table2,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export type MatchTabKey = 'overview' | 'stats' | 'lineups' | 'markets' | 'table' | 'news'

export type MatchTabPanel = {
  id: MatchTabKey
  label: string
  content: ReactNode
}

const ICONS: Record<MatchTabKey, typeof LayoutGrid> = {
  overview: LayoutGrid,
  stats: BarChart3,
  lineups: Users,
  markets: Activity,
  table: Table2,
  news: Newspaper,
}

export function MatchCentreTabs({
  panels,
  defaultTab = 'overview',
}: {
  panels: MatchTabPanel[]
  defaultTab?: MatchTabKey
}) {
  const validInitial = panels.some((p) => p.id === defaultTab)
    ? defaultTab
    : panels[0]?.id ?? 'overview'
  const [activeTab, setActiveTab] = useState<MatchTabKey>(validInitial)
  const activePanel = panels.find((p) => p.id === activeTab) ?? panels[0]

  if (!panels.length) return null

  return (
    <div className="space-y-5">
      {/* Sticky frosted glass tab dock — matches Reference Image 3 (Lineup / Tactics / Stats / Table) */}
      <div className="sticky top-[56px] z-30 -mx-4 px-4 py-2 sm:mx-0 sm:px-0">
        <div
          role="tablist"
          aria-label="Match centre sections"
          className="no-scrollbar glass-dock flex items-center gap-1 overflow-x-auto rounded-full p-1.5"
        >
          {panels.map((panel) => {
            const Icon = ICONS[panel.id]
            const active = panel.id === activePanel?.id
            return (
              <button
                key={panel.id}
                type="button"
                role="tab"
                id={`tab-${panel.id}`}
                aria-selected={active}
                aria-controls={`panel-${panel.id}`}
                onClick={() => setActiveTab(panel.id)}
                className={cn(
                  'inline-flex h-9 shrink-0 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime sm:flex-none',
                  active
                    ? 'glass-lime-slab'
                    : 'text-paper/72 hover:bg-white/[0.08] hover:text-paper',
                )}
              >
                <Icon aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={active ? 2.4 : 2} />
                <span>{panel.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Focused single-tab panel — ends endless vertical scrolling */}
      {activePanel ? (
        <div
          key={activePanel.id}
          role="tabpanel"
          id={`panel-${activePanel.id}`}
          aria-labelledby={`tab-${activePanel.id}`}
          className="page-enter"
        >
          {activePanel.content}
        </div>
      ) : null}
    </div>
  )
}
