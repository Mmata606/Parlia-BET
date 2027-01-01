'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useAppSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'

export type CarouselSlide = {
  id: string
  content: React.ReactNode
}

export function DynamicCarousel({
  slides,
  ariaLabel,
  eyebrow,
  title,
  emptyMessage = 'Nothing to display in this carousel right now.',
  intervalMs = 5200,
  tone = 'light',
  className,
}: {
  slides: CarouselSlide[]
  ariaLabel: string
  eyebrow?: string
  title?: string
  emptyMessage?: string
  intervalMs?: number
  tone?: 'light' | 'dark'
  className?: string
}) {
  const { settings } = useAppSettings()
  const [activeIndex, setActiveIndex] = useState(0)
  const [userPaused, setUserPaused] = useState(false)
  const [hoverPaused, setHoverPaused] = useState(false)
  const [focusPaused, setFocusPaused] = useState(false)
  const [inView, setInView] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const containerRef = useRef<HTMLElement>(null)

  const count = slides.length
  const safeIndex = count > 0 ? activeIndex % count : 0

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Off-screen animation suspension to preserve CPU/battery on mobile
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.15 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const autoPlayAllowed =
    count > 1 &&
    !userPaused &&
    !hoverPaused &&
    !focusPaused &&
    inView &&
    !reducedMotion &&
    !settings.lowDataMode &&
    settings.visualMode !== 'performance'

  const goTo = useCallback(
    (next: number) => {
      if (count === 0) return
      setActiveIndex(((next % count) + count) % count)
    },
    [count],
  )

  const goNext = useCallback(() => goTo(safeIndex + 1), [goTo, safeIndex])
  const goPrev = useCallback(() => goTo(safeIndex - 1), [goTo, safeIndex])

  useEffect(() => {
    if (!autoPlayAllowed) return
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count)
    }, intervalMs)
    return () => window.clearInterval(id)
  }, [autoPlayAllowed, count, intervalMs])

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || count <= 1) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current
    const delta = endX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) < 40) return
    if (delta < 0) goNext()
    else goPrev()
  }

  const isDark = tone === 'dark'

  return (
    <section
      ref={containerRef}
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setFocusPaused(true)}
      onBlur={() => setFocusPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          goNext()
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          goPrev()
        }
      }}
      className={cn(
        'overflow-hidden rounded-3xl p-4 sm:p-5',
        isDark ? 'glass-panel-dark text-paper' : 'glass-panel text-ink',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="min-w-0">
          {eyebrow ? (
            <p
              className={cn(
                'font-mono text-[9px] uppercase tracking-[0.16em]',
                isDark ? 'text-lime' : 'text-muted-foreground',
              )}
            >
              {eyebrow}
            </p>
          ) : null}
          {title ? (
            <h2 className="mt-0.5 font-display text-lg font-extrabold leading-tight tracking-[-0.03em] sm:text-xl">
              {title}
            </h2>
          ) : null}
        </div>

        {count > 1 ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? 'Play carousel' : 'Pause carousel'}
              aria-pressed={userPaused}
              className={cn(
                'grid size-8 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2',
                isDark
                  ? 'border-paper/20 bg-paper/10 text-paper hover:bg-paper/20 focus-visible:ring-lime'
                  : 'border-ink/15 bg-card/80 text-ink hover:bg-secondary focus-visible:ring-ring',
              )}
            >
              {userPaused ? (
                <Play aria-hidden="true" className="size-3.5" />
              ) : (
                <Pause aria-hidden="true" className="size-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className={cn(
                'grid size-8 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2',
                isDark
                  ? 'border-paper/20 bg-paper/10 text-paper hover:bg-paper/20 focus-visible:ring-lime'
                  : 'border-ink/15 bg-card/80 text-ink hover:bg-secondary focus-visible:ring-ring',
              )}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className={cn(
                'grid size-8 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2',
                isDark
                  ? 'border-paper/20 bg-paper/10 text-paper hover:bg-paper/20 focus-visible:ring-lime'
                  : 'border-ink/15 bg-card/80 text-ink hover:bg-secondary focus-visible:ring-ring',
              )}
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        ) : null}
      </div>

      {count === 0 ? (
        <div
          className={cn(
            'rounded-2xl border px-4 py-8 text-center text-xs',
            isDark
              ? 'border-paper/10 bg-paper/5 text-paper/70'
              : 'border-ink/10 bg-secondary/40 text-muted-foreground',
          )}
        >
          {emptyMessage}
        </div>
      ) : (
        <>
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative overflow-hidden rounded-2xl"
          >
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{
                transform: `translate3d(-${safeIndex * 100}%, 0, 0)`,
              }}
            >
              {slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`Slide ${idx + 1} of ${count}`}
                  aria-hidden={idx !== safeIndex}
                  className="w-full shrink-0"
                >
                  {slide.content}
                </div>
              ))}
            </div>
          </div>

          {count > 1 ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose slide">
                {slides.map((slide, idx) => {
                  const active = idx === safeIndex
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Go to slide ${idx + 1}`}
                      onClick={() => goTo(idx)}
                      className={cn(
                        'h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2',
                        active
                          ? isDark
                            ? 'w-6 bg-lime focus-visible:ring-lime'
                            : 'w-6 bg-ink focus-visible:ring-ring'
                          : isDark
                            ? 'w-1.5 bg-paper/30 hover:bg-paper/55 focus-visible:ring-lime'
                            : 'w-1.5 bg-ink/20 hover:bg-ink/45 focus-visible:ring-ring',
                      )}
                    />
                  )
                })}
              </div>
              <span
                className={cn(
                  'font-mono text-[10px] uppercase tracking-[0.1em]',
                  isDark ? 'text-paper/60' : 'text-muted-foreground',
                )}
              >
                {safeIndex + 1} / {count}
                {settings.lowDataMode ? ' · paused' : ''}
              </span>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}
