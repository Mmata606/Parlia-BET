'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const WIRE_TABS = [
  { href: '/wire', label: 'All Headlines' },
  { href: '/wire/breaking', label: 'Breaking' },
  { href: '/wire/international', label: 'International' },
  { href: '/wire/south-africa', label: 'South Africa' },
  { href: '/wire/transfers', label: 'Transfer Centre' },
  { href: '/wire/squad-watch', label: 'Squad Watch' },
  { href: '/wire/saved', label: 'Saved & Followed' },
  { href: '/wire/archive', label: 'Archive' },
]

export function WireSubnav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Insider Wire sections"
      className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap"
    >
      {WIRE_TABS.map((tab) => {
        const active =
          tab.href === '/wire'
            ? pathname === '/wire'
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={false}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'border-ink bg-ink text-lime'
                : 'border-ink/12 bg-card text-ink/80 hover:bg-secondary',
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
