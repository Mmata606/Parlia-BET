'use client'

import Link from 'next/link'
import {
  Activity,
  Bell,
  CalendarDays,
  Home,
  Search,
  Table2,
  User,
  Users,
} from 'lucide-react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Logo } from './logo'
import { DrawerTrigger, SiteMenu } from './site-menu'

const TOP_LINKS = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/card', label: 'Fixtures', icon: CalendarDays },
  { href: '/live', label: 'Live', icon: Activity },
  { href: '/standings', label: 'Tables', icon: Table2 },
  { href: '/players', label: 'Players', icon: Users },
]

export function SiteHeaderClient({
  dateLabel,
  compactDateLabel,
}: {
  dateLabel: string
  compactDateLabel: string
}) {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#060906]/82 text-paper backdrop-blur-2xl">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Brand / mobile drawer trigger */}
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <div className="lg:hidden">
            <DrawerTrigger tone="dark" />
            <SiteMenu hideTrigger />
          </div>
          <div className="lg:hidden">
            <Logo tone="dark" href="/" prefetch={false} />
          </div>
          <span className="hidden whitespace-nowrap font-mono text-[11px] tracking-[0.06em] text-paper/60 lg:inline">
            {dateLabel}
          </span>
        </div>

        {/* Zone 2: Clean centered single-line icon+label navigation */}
        <nav aria-label="Top navigation" className="hidden items-center gap-1.5 md:flex">
          {TOP_LINKS.map(({ href, label, icon: Icon }) => {
            const active =
              href === '/'
                ? pathname === '/'
                : pathname === href ||
                  pathname.startsWith(`${href}/`) ||
                  (href === '/card' && (pathname.startsWith('/match/') || pathname === '/fixtures'))
            return (
              <Link
                key={href}
                href={href}
                prefetch={false}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                  active
                    ? 'bg-lime/12 text-lime shadow-[inset_0_0_0_1px_rgb(201_242_79/0.32)]'
                    : 'text-paper/70 hover:bg-white/[0.06] hover:text-paper',
                )}
              >
                <Icon aria-hidden="true" className="size-3.5" strokeWidth={active ? 2.4 : 2} />
                <span>{label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Zone 3: Working global search, alerts, profile actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="mr-1 font-mono text-[10px] tracking-[0.06em] text-paper/55 sm:hidden">
            {compactDateLabel}
          </span>
          <Link
            href="/search"
            prefetch={false}
            aria-label="Global search"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/12 bg-white/[0.05] text-paper/80 transition-colors hover:border-lime/50 hover:text-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
          >
            <Search aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href="/notifications"
            prefetch={false}
            aria-label="Notifications"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/12 bg-white/[0.05] text-paper/80 transition-colors hover:border-lime/50 hover:text-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
          >
            <Bell aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href="/profile"
            prefetch={false}
            aria-label="Profile"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/12 bg-white/[0.05] text-paper/80 transition-colors hover:border-lime/50 hover:text-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
          >
            <User aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </header>
  )
}
