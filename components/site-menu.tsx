'use client'

import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NAV_GROUPS } from './app-shell/desktop-sidebar'
import { useDrawer } from './app-shell/drawer-context'
import { Logo } from './logo'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function DrawerTrigger({
  tone = 'light',
}: {
  tone?: 'light' | 'dark'
}) {
  const { open, openDrawer } = useDrawer()

  return (
    <button
      type="button"
      onClick={(e) => openDrawer(e.currentTarget)}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label="Open menu"
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
        tone === 'dark'
          ? 'border-paper/15 bg-paper/[0.06] text-paper hover:bg-paper/15'
          : 'border-ink/15 bg-card text-ink hover:bg-secondary',
      )}
    >
      <Menu aria-hidden="true" className="size-4" />
    </button>
  )
}

export function SiteMenu({ hideTrigger = false }: { hideTrigger?: boolean }) {
  const pathname = usePathname()
  const { open, closeDrawer, lastTriggerRef } = useDrawer()
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const trigger = lastTriggerRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeDrawer()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE)
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      trigger?.focus()
    }
  }, [open, closeDrawer, lastTriggerRef])

  return (
    <>
      {hideTrigger ? null : <DrawerTrigger />}

      {open
        ? createPortal(
            <div className="fixed inset-0 z-[90]">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close menu"
                onClick={closeDrawer}
                className="absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-[3px]"
              />

              <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Parliabet navigation menu"
                className="glass-drawer absolute inset-y-0 left-0 flex w-full max-w-[330px] flex-col overflow-hidden text-paper shadow-[0_30px_80px_-20px_rgb(0_0_0/0.85)]"
              >
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-paper/10 px-4 py-3.5">
                  <Logo tone="dark" href="/" prefetch={false} />
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={closeDrawer}
                    aria-label="Close menu"
                    className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper/10 text-paper transition-colors hover:bg-paper/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
                  <nav aria-label="Mobile drawer menu" className="space-y-5">
                    {NAV_GROUPS.map((group) => (
                      <div key={group.heading}>
                        <p className="mb-1.5 px-3 font-mono text-[9px] uppercase tracking-[0.16em] text-paper/45">
                          {group.heading}
                        </p>
                        <ul className="space-y-0.5">
                          {group.items.map((item) => {
                            const Icon = item.icon
                            const active =
                              item.href === '/'
                                ? pathname === '/'
                                : pathname === item.href ||
                                  pathname.startsWith(`${item.href}/`) ||
                                  Boolean(
                                    item.matchPrefixes?.some(
                                      (p) => pathname === p || pathname.startsWith(`${p}/`),
                                    ),
                                  )
                            return (
                              <li key={item.href}>
                                <Link
                                  href={item.href}
                                  prefetch={false}
                                  onClick={closeDrawer}
                                  aria-current={active ? 'page' : undefined}
                                  className={cn(
                                    'group flex h-11 items-center gap-3 rounded-xl px-3 text-[13.5px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                                    active
                                      ? 'glass-lime-slab'
                                      : 'text-paper/85 hover:bg-white/[0.08] hover:text-paper',
                                  )}
                                >
                                  <Icon
                                    aria-hidden="true"
                                    className={cn(
                                      'size-4 shrink-0',
                                      active ? 'text-ink' : 'text-paper/60 group-hover:text-lime',
                                    )}
                                  />
                                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                                  <ChevronRight
                                    aria-hidden="true"
                                    className={cn(
                                      'size-4 shrink-0',
                                      active ? 'text-ink/70' : 'text-paper/30',
                                    )}
                                  />
                                </Link>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    ))}
                  </nav>

                  <div className="mt-5 grid grid-cols-2 gap-1.5 border-t border-white/10 pt-4">
                    {[
                      { href: '/settings', label: 'Settings' },
                      { href: '/methodology', label: 'Methodology' },
                      { href: '/support', label: 'Support' },
                      { href: '/responsible-play', label: 'Responsible Play' },
                    ].map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        prefetch={false}
                        onClick={closeDrawer}
                        className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-center text-xs font-medium text-paper/75 transition-colors hover:border-lime/40 hover:text-lime"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>

                  <p className="mt-4 px-2 pb-2 text-center text-[11px] leading-relaxed text-paper/50">
                    <span className="font-semibold text-paper/80">18+.</span> Play responsibly.
                    ParliaBet publishes probabilities and analysis, not bookmaker odds.
                  </p>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
