import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { WeatherBoard } from '@/components/weather/weather-board'
import { getFeaturedStadiumWeather } from '@/lib/weather/provider'

export const revalidate = 600

export const metadata: Metadata = {
  title: 'ParliaBet Weather — Stadium Forecasts',
  description: 'Verified stadium weather forecasts powered by MET Norway with Open-Meteo fallback.',
}

export default async function WeatherPage() {
  const forecasts = await getFeaturedStadiumWeather([
    'fnb-stadium',
    'loftus-versfeld',
    'orlando-stadium',
    'dhl-stadium',
    'moses-mabhida',
    'emirates-stadium',
    'anfield',
    'etihad-stadium',
    'old-trafford',
    'stamford-bridge',
    'santiago-bernabeu',
    'san-siro',
  ])

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="text-ink">
          <WeatherBoard forecasts={forecasts} />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
