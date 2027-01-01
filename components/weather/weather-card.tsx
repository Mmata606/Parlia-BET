import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Droplets, Sun, Thermometer, Wind } from 'lucide-react'
import { formatKickoff } from '@/lib/format'
import type { StadiumForecast, WeatherCondition } from '@/lib/weather/provider'
import { cn } from '@/lib/utils'

export function WeatherGlyph({ condition, className }: { condition: WeatherCondition; className?: string }) {
  switch (condition) {
    case 'clear':
      return <Sun aria-hidden="true" className={cn('weather-sun-spin text-amber', className)} />
    case 'partly-cloudy':
      return <CloudSun aria-hidden="true" className={cn('weather-cloud-drift text-amber', className)} />
    case 'cloudy':
      return <Cloud aria-hidden="true" className={cn('weather-cloud-drift text-paper/80', className)} />
    case 'rain':
      return <CloudRain aria-hidden="true" className={cn('text-lime', className)} />
    case 'storm':
      return <CloudLightning aria-hidden="true" className={cn('weather-bolt-flash text-amber', className)} />
    case 'windy':
      return <Wind aria-hidden="true" className={cn('weather-wind-line text-lime', className)} />
    case 'fog':
      return <CloudFog aria-hidden="true" className={cn('weather-cloud-drift text-muted-foreground', className)} />
  }
}

export function WeatherBackdropFx({ condition }: { condition: WeatherCondition }) {
  if (condition === 'rain' || condition === 'storm') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {[12, 28, 44, 61, 76, 89].map((left, idx) => (
          <span
            key={left}
            className="weather-rain-drop absolute top-0 h-4 w-[1.5px] rounded-full bg-lime/35"
            style={{ left: `${left}%`, animationDelay: `${idx * 0.18}s` }}
          />
        ))}
      </div>
    )
  }
  if (condition === 'windy') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {[22, 48, 72].map((top, idx) => (
          <span
            key={top}
            className="weather-wind-line absolute right-4 h-[1.5px] w-16 rounded-full bg-lime/30"
            style={{ top: `${top}%`, animationDelay: `${idx * 0.4}s` }}
          />
        ))}
      </div>
    )
  }
  return null
}

export function WeatherCard({
  forecast,
  compact = false,
}: {
  forecast: StadiumForecast
  compact?: boolean
}) {
  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-3xl',
        compact ? 'glass-panel-dark p-4 text-paper' : 'glass-panel p-5 text-ink',
      )}
    >
      <WeatherBackdropFx condition={forecast.condition} />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              'font-mono text-[9px] uppercase tracking-[0.14em]',
              compact ? 'text-lime' : 'text-moss',
            )}
          >
            {forecast.city}, {forecast.country}
          </p>
          <h3 className={cn('mt-0.5 truncate font-display font-extrabold tracking-[-0.03em]', compact ? 'text-base' : 'text-lg')}>
            {forecast.stadiumName}
          </h3>
          <p className={cn('mt-1 text-xs font-medium', compact ? 'text-paper/75' : 'text-muted-foreground')}>
            {forecast.conditionLabel} · {formatKickoff(forecast.forecastTime)} SAST forecast
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 rounded-2xl bg-ink/85 px-3 py-2 text-paper">
          <WeatherGlyph condition={forecast.condition} className="size-5" />
          <span className="font-display text-2xl font-extrabold leading-none tabular-nums">
            {Math.round(forecast.temperatureC)}°
          </span>
        </div>
      </div>

      <dl className={cn('relative z-10 mt-4 grid grid-cols-4 gap-2 border-t pt-3 text-center', compact ? 'border-paper/15' : 'border-ink/10')}>
        <div>
          <dt className={cn('flex items-center justify-center gap-1 font-mono text-[9px] uppercase', compact ? 'text-paper/55' : 'text-muted-foreground')}>
            <Thermometer aria-hidden="true" className="size-2.5" /> Feels
          </dt>
          <dd className="mt-1 font-mono text-xs font-medium tabular-nums">
            {forecast.apparentTemperatureC !== null ? `${Math.round(forecast.apparentTemperatureC)}°C` : '—'}
          </dd>
        </div>
        <div>
          <dt className={cn('flex items-center justify-center gap-1 font-mono text-[9px] uppercase', compact ? 'text-paper/55' : 'text-muted-foreground')}>
            <CloudRain aria-hidden="true" className="size-2.5" /> Rain
          </dt>
          <dd className="mt-1 font-mono text-xs font-medium tabular-nums">
            {forecast.precipitationMm !== null ? `${forecast.precipitationMm}mm` : '—'}
          </dd>
        </div>
        <div>
          <dt className={cn('flex items-center justify-center gap-1 font-mono text-[9px] uppercase', compact ? 'text-paper/55' : 'text-muted-foreground')}>
            <Wind aria-hidden="true" className="size-2.5" /> Wind
          </dt>
          <dd className="mt-1 font-mono text-xs font-medium tabular-nums">
            {Math.round(forecast.windSpeedKmh)} km/h
          </dd>
        </div>
        <div>
          <dt className={cn('flex items-center justify-center gap-1 font-mono text-[9px] uppercase', compact ? 'text-paper/55' : 'text-muted-foreground')}>
            <Droplets aria-hidden="true" className="size-2.5" /> Hum
          </dt>
          <dd className="mt-1 font-mono text-xs font-medium tabular-nums">
            {forecast.humidityPct !== null ? `${forecast.humidityPct}%` : '—'}
          </dd>
        </div>
      </dl>

      <p className={cn('relative z-10 mt-3 font-mono text-[9px] uppercase tracking-[0.08em]', compact ? 'text-paper/55' : 'text-muted-foreground')}>
        Source:{' '}
        <a
          href={forecast.providerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          {forecast.providerAttribution}
        </a>
        {forecast.cached ? ' · Cached' : ''}
      </p>
    </article>
  )
}
