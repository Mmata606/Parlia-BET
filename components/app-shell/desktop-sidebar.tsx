'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Activity,
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarDays,
  CloudSun,
  Globe2,
  HelpCircle,
  Home,
  Info,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Scale,
  Settings,
  Shield,
  Table2,
  Ticket,
  TrendingUp,
  Tv,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Logo } from '../logo'

export type NavGroup = {
  heading: string
  items: Array<{
    href: string
    label: string
    icon: LucideIcon
    matchPrefixes?: string[]
  }>
}

export const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Matchday',
    items: [
      { href: '/', label: 'Dashboard', icon: Home },
      { href: '/card', label: 'Fixtures', icon: CalendarDays, matchPrefixes: ['/fixtures', '/match'] },
      { href: '/live', label: 'Live Scores', icon: Activity },
      { href: '/saved', label: 'Saved', icon: Bookmark },
    ],
  },
  {
    heading: 'Explore',
    items: [
      { href: '/competitions', label: 'Competitions', icon: Globe2, matchPrefixes: ['/leagues'] },
      { href: '/standings', label: 'Standings', icon: Table2 },
      { href: '/teams', label: 'Teams', icon: Shield, matchPrefixes: ['/team'] },
      { href: '/players', label: 'Players', icon: Users },
    ],
  },
  {
    heading: 'Intelligence',
    items: [
      { href: '/plus-one', label: 'Predictions', icon: Layers, matchPrefixes: ['/predictions'] },
      { href: '/odds', label: 'Fair Odds', icon: Scale },
      { href: '/statistics', label: 'Statistics', icon: BarChart3 },
      { href: '/performance', label: 'Performance', icon: TrendingUp },
    ],
  },
  {
    heading: 'Media & Tools',
    items: [
      { href: '/wire', label: 'News Wire', icon: Radio, matchPrefixes: ['/news'] },
      { href: '/my-bets', label: 'My Bets', icon: Ticket },
      { href: '/weather', label: 'Weather', icon: CloudSun },
      { href: '/watch', label: 'Watch Centre', icon: Tv },
    ],
  },
]

const FOOTER_UTILITY_LINKS = [
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/methodology', label: 'Methodology', icon: BookOpen },
  { href: '/support', label: 'Support', icon: HelpCircle },
  { href: '/about', label: 'About', icon: Info },
]

const SIDEBAR_STORAGE_KEY = 'parliabet.sidebar.collapsed.v1'

function isItemActive(pathname: string, href: string, prefixes?: string[]): boolean {
  if (href === '/') return pathname === '/'
  if (href === '/players') return pathname === '/players' || (pathname.startsWith('/players/') && !pathname.startsWith('/players/compare'))
  if (pathname === href || pathname.startsWith(`${href}/`)) return true
  if (prefixes?.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return true
  return false
}

export function DesktopSidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1')
    } catch {
      // ignore storage errors
    }
  }, [])

  const toggle = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0')
      } catch {
        // ignore
      }
      return next
    })
  }

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={cn(
        'glass-sidebar sticky top-0 hidden h-screen shrink-0 flex-col text-paper transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[72px]' : 'w-[244px]',
      )}
    >
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-paper/10 px-3.5">
        {collapsed ? (
          <Link
            href="/"
            prefetch={false}
            aria-label="ParliaBet Home"
            className="mx-auto grid size-9 place-items-center rounded-xl bg-[#080B10] p-1.5 ring-1 ring-[#B9FF32]/40 transition-colors hover:ring-[#B9FF32]"
          >
            <img src="/parliabet-monogram.svg" alt="ParliaBet" className="h-auto w-full" />
          </Link>
        ) : (
          <Logo tone="dark" href="/" prefetch={false} />
        )}
        {!collapsed ? (
          <button
            type="button"
            onClick={toggle}
            aria-label="Collapse sidebar"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-paper/60 transition-colors hover:bg-paper/10 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
          >
            <PanelLeftClose aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>

      {collapsed ? (
        <div className="flex justify-center border-b border-paper/10 py-2">
          <button
            type="button"
            onClick={toggle}
            aria-label="Expand sidebar"
            className="grid size-9 place-items-center rounded-lg text-paper/65 transition-colors hover:bg-paper/10 hover:text-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
          >
            <PanelLeftOpen aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      <nav className="no-scrollbar flex-1 overflow-y-auto px-2.5 py-3">
        <div className="space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              {!collapsed ? (
                <p className="mb-1.5 px-2.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-paper/45">
                  {group.heading}
                </p>
              ) : null}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const active = isItemActive(pathname, item.href, item.matchPrefixes)
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={false}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                          collapsed ? 'justify-center px-0' : '',
                          active
                            ? 'glass-lime-slab'
                            : 'text-paper/72 hover:bg-white/[0.08] hover:text-paper',
                        )}
                      >
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            'size-4 shrink-0',
                            active ? 'text-ink' : 'text-paper/50',
                          )}
                          strokeWidth={active ? 2.4 : 2}
                        />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="border-t border-white/10 px-2.5 py-2.5">
        {!collapsed ? (
          <div className="grid grid-cols-2 gap-1">
            {FOOTER_UTILITY_LINKS.map((item) => {
              const Icon = item.icon
              const active = isItemActive(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap',
                    active ? 'bg-lime/15 text-lime' : 'text-paper/55 hover:bg-white/[0.06] hover:text-paper',
                  )}
                >
                  <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              )
            })}
          </div>
        ) : (
          <Link
            href="/settings"
            prefetch={false}
            title="Settings"
            aria-label="Settings"
            className="mx-auto grid size-9 place-items-center rounded-xl text-paper/60 transition-colors hover:bg-white/[0.08] hover:text-lime"
          >
            <Settings aria-hidden="true" className="size-4" />
          </Link>
        )}
      </div>
    </aside>
  )
}
