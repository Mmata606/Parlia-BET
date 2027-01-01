'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import Image from 'next/image'

const HOLD_MS = 680
const FADE_MS = 220

export function PageTransitionOverlay() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const routeKey = `${pathname}?${searchParams?.toString() ?? ''}`

  const [phase, setPhase] = useState<'idle' | 'entering' | 'fading'>('idle')
  const [progress, setProgress] = useState(0)

  const startRef = useRef<number>(0)
  const timersRef = useRef<number[]>([])
  const prevRouteRef = useRef<string>(routeKey)

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
  }

  const triggerTransition = () => {
    if (typeof window === 'undefined') return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    clearTimers()
    startRef.current = Date.now()
    setPhase('entering')
    setProgress(22)

    timersRef.current.push(
      window.setTimeout(() => setProgress(68), 140),
      window.setTimeout(() => setProgress(92), 420),
      window.setTimeout(() => {
        setProgress(100)
        setPhase('fading')
        timersRef.current.push(
          window.setTimeout(() => {
            setPhase('idle')
            setProgress(0)
          }, FADE_MS),
        )
      }, HOLD_MS),
    )
  }

  // Listen for internal link clicks across the app
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return
      if (event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const target = event.target as HTMLElement | null
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== '_self') return
      if (anchor.hasAttribute('download')) return

      const hrefAttr = anchor.getAttribute('href')
      if (!hrefAttr || hrefAttr.startsWith('#') || hrefAttr.startsWith('mailto:') || hrefAttr.startsWith('tel:')) {
        return
      }

      let dest: URL
      try {
        dest = new URL(anchor.href, window.location.href)
      } catch {
        return
      }

      if (dest.origin !== window.location.origin) return

      // Skip same-page hash jumps
      if (
        dest.pathname === window.location.pathname &&
        dest.search === window.location.search
      ) {
        return
      }

      triggerTransition()
    }

    document.addEventListener('click', handleClick, { capture: true })
    return () => {
      document.removeEventListener('click', handleClick, { capture: true })
      clearTimers()
    }
  }, [])

  // Ensure route change finishes cleanly after at least HOLD_MS
  useEffect(() => {
    if (prevRouteRef.current === routeKey) return
    prevRouteRef.current = routeKey

    if (phase === 'idle') return

    const elapsed = Date.now() - startRef.current
    const remaining = Math.max(0, HOLD_MS - elapsed)

    clearTimers()
    timersRef.current.push(
      window.setTimeout(() => {
        setProgress(100)
        setPhase('fading')
        timersRef.current.push(
          window.setTimeout(() => {
            setPhase('idle')
            setProgress(0)
          }, FADE_MS),
        )
      }, remaining),
    )
  }, [routeKey, phase])

  if (phase === 'idle') return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-ink text-paper transition-opacity duration-200 ${
        phase === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <div className="relative grid size-16 place-items-center rounded-2xl border border-lime/30 bg-pitch shadow-[0_20px_50px_-15px_rgb(201_242_79/0.35)]">
          <Image
            src="/parliabet-icon.svg"
            alt="Parliabet"
            width={36}
            height={36}
            priority
            className="animate-pulse"
          />
        </div>
        <p className="mt-5 font-display text-lg font-extrabold tracking-[-0.04em] text-paper">
          PARLIABET
        </p>
        <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-lime">
          Loading matchday desk
        </p>
        <div className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-paper/12">
          <div
            className="h-full rounded-full bg-lime transition-[width] duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  )
}
