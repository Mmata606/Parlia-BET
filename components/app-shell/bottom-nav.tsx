'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Activity, CalendarDays, Home, MoreHorizontal, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDrawer } from './drawer-context'

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
  {
    href: '/fixtures',
    label: 'Fixtures',
    icon: CalendarDays,
    match: (p: string) => p === '/fixtures' || p === '/card' || p.startsWith('/match/'),
  },
  {
    href: '/live',
    label: 'Live',
    icon: Activity,
    match: (p: string) => p === '/live',
  },
  {
    href: '/players',
    label: 'Players',
    icon: Users,
    match: (p: string) => p.startsWith('/players'),
  },
]

export function BottomNav() {
  const pathname = usePathname()
  const { open, openDrawer } = useDrawer()

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(env(safe-area-inset-bottom),0.65rem)] pt-2 lg:hidden">
      <nav
        aria-label="Mobile navigation"
        className="glass-dock pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-full p-1.5 text-paper"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname)
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[10px] font-bold tracking-[0.01em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                active ? 'glass-lime-slab' : 'text-paper/70 hover:bg-white/[0.08] hover:text-paper',
              )}
            >
              <Icon aria-hidden="true" className="size-[17px]" strokeWidth={active ? 2.4 : 2} />
              <span className="leading-none whitespace-nowrap">{label}</span>
            </Link>
          )
        })}

        <button
          type="button"
          onClick={(e) => openDrawer(e.currentTarget)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn(
            'flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[10px] font-bold tracking-[0.01em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
            open ? 'glass-lime-slab' : 'text-paper/70 hover:bg-white/[0.08] hover:text-paper',
          )}
        >
          <MoreHorizontal aria-hidden="true" className="size-[17px]" strokeWidth={2.2} />
          <span className="leading-none whitespace-nowrap">More</span>
        </button>
      </nav>
    </div>
  )
}
