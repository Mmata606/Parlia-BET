'use client'

import { useMemo, useState } from 'react'
import { BrandFeatureBadge } from '@/components/immersive/brand-badge'
import { DynamicCarousel } from '@/components/immersive/dynamic-carousel'
import { TiltCard } from '@/components/immersive/tilt-card'
import type { StadiumForecast } from '@/lib/weather/provider'
import { cn } from '@/lib/utils'
import { WeatherCard } from './weather-card'

export function WeatherBoard({ forecasts }: { forecasts: StadiumForecast[] }) {
  const [region, setRegion] = useState<'all' | 'south-africa' | 'europe'>('all')

  const filtered = useMemo(
    () => forecasts.filter((f) => region === 'all' || f.region === region),
    [forecasts, region],
  )

  const carouselSlides = useMemo(
    () =>
      forecasts.slice(0, 6).map((f) => ({
        id: f.stadiumId,
        content: <WeatherCard forecast={f} compact />,
      })),
    [forecasts],
  )

  return (
    <div className="page-enter space-y-5">
      <section className="glass-panel-dark overflow-hidden rounded-[28px] p-5 text-paper sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BrandFeatureBadge feature="weather" tone="lime" />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/65">
            MET Norway primary · Open-Meteo fallback
          </span>
        </div>
        <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-extrabold leading-[0.95] tracking-[-0.05em]">
          Stadium weather, verified.
        </h1>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-paper/75 sm:text-sm">
          Live kick-off forecasts for verified South African and European football venues. Informational only — never alters match probabilities without historical validation.
        </p>
      </section>

      <DynamicCarousel
        slides={carouselSlides}
        ariaLabel="Stadium weather highlights"
        eyebrow="Live Conditions"
        title="Featured stadium weather"
        emptyMessage="Stadium weather forecasts are temporarily unavailable."
        tone="light"
      />

      <div className="flex flex-wrap gap-2">
        {([
          ['all', 'All venues'],
          ['south-africa', 'South Africa'],
          ['europe', 'Europe'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={region === key}
            onClick={() => setRegion(key)}
            className={cn(
              'h-9 rounded-full border px-4 text-xs font-bold transition-colors',
              region === key
                ? 'border-ink bg-ink text-lime'
                : 'glass-floating-pill text-ink hover:bg-secondary',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="perspective-stage grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((forecast) => (
            <TiltCard key={forecast.stadiumId} maxTilt={3}>
              <WeatherCard forecast={forecast} />
            </TiltCard>
          ))}
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-10 text-center text-sm text-muted-foreground">
          No verified stadium forecasts returned for this region right now.
        </div>
      )}
    </div>
  )
}
