import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { VERIFIED_STADIUMS, type VerifiedStadium } from './stadiums'

export type WeatherCondition =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rain'
  | 'storm'
  | 'windy'
  | 'fog'

export type StadiumForecast = {
  stadiumId: string
  stadiumName: string
  city: string
  country: string
  region: VerifiedStadium['region']
  lat: number
  lon: number
  forecastTime: string
  updatedAt: string
  temperatureC: number
  apparentTemperatureC: number | null
  precipitationMm: number | null
  windSpeedKmh: number
  humidityPct: number | null
  condition: WeatherCondition
  conditionLabel: string
  provider: 'MET Norway' | 'Open-Meteo'
  providerAttribution: string
  providerUrl: string
  cached: boolean
  /** Weather is informational only until validated in historical walk-forward replay. */
  affectsPredictionModel: false
}

const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour (respects MET Norway caching guidelines)
const CACHE_PATH = path.join('/tmp', 'parliabet-weather-cache.json')
const TIMEOUT_MS = 6_500

type CacheMap = Record<string, { expiresAt: number; forecast: StadiumForecast }>

let memoryCache: CacheMap | null = null
const inFlight = new Map<string, Promise<StadiumForecast | null>>()

function readCache(): CacheMap {
  if (memoryCache) return memoryCache
  try {
    if (existsSync(CACHE_PATH)) {
      const parsed = JSON.parse(readFileSync(CACHE_PATH, 'utf-8')) as CacheMap
      if (parsed && typeof parsed === 'object') {
        memoryCache = parsed
        return parsed
      }
    }
  } catch {
    // ignore
  }
  memoryCache = {}
  return memoryCache
}

function writeCache(map: CacheMap): void {
  memoryCache = map
  try {
    writeFileSync(CACHE_PATH, JSON.stringify(map), { encoding: 'utf-8', mode: 0o600 })
  } catch {
    // ignore ephemeral write errors
  }
}

function mapMetSymbol(symbolCode: string, windKmh: number): {
  condition: WeatherCondition
  label: string
} {
  const s = symbolCode.toLowerCase()
  if (s.includes('thunder')) return { condition: 'storm', label: 'Thunderstorms' }
  if (s.includes('rain') || s.includes('sleet') || s.includes('shower')) {
    return { condition: 'rain', label: s.includes('heavy') ? 'Heavy rain' : 'Rain / showers' }
  }
  if (s.includes('fog')) return { condition: 'fog', label: 'Fog / mist' }
  if (windKmh >= 36) return { condition: 'windy', label: 'Windy' }
  if (s.includes('cloudy') && !s.includes('partly')) return { condition: 'cloudy', label: 'Overcast' }
  if (s.includes('partly') || s.includes('fair')) return { condition: 'partly-cloudy', label: 'Partly cloudy' }
  if (s.includes('clear')) return { condition: 'clear', label: 'Clear skies' }
  return { condition: 'partly-cloudy', label: 'Mixed conditions' }
}

function mapWmoCode(code: number, windKmh: number): {
  condition: WeatherCondition
  label: string
} {
  if (code >= 95) return { condition: 'storm', label: 'Thunderstorms' }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'rain', label: 'Rain / showers' }
  }
  if (code === 45 || code === 48) return { condition: 'fog', label: 'Fog / mist' }
  if (windKmh >= 36) return { condition: 'windy', label: 'Windy' }
  if (code === 3) return { condition: 'cloudy', label: 'Overcast' }
  if (code === 1 || code === 2) return { condition: 'partly-cloudy', label: 'Partly cloudy' }
  return { condition: 'clear', label: 'Clear skies' }
}

/** Standard wind-chill / Steadman apparent-temperature approximation when API omits feels-like. */
function computeApparentTemp(tempC: number, windKmh: number, humidityPct: number | null): number {
  const windMs = windKmh / 3.6
  if (tempC <= 10 && windKmh > 4.8) {
    return Number((13.12 + 0.6215 * tempC - 11.37 * windKmh ** 0.16 + 0.3965 * tempC * windKmh ** 0.16).toFixed(1))
  }
  const rh = humidityPct ?? 55
  const vaporPressure = (rh / 100) * 6.105 * Math.exp((17.27 * tempC) / (237.7 + tempC))
  return Number((tempC + 0.33 * vaporPressure - 0.7 * windMs - 4.0).toFixed(1))
}

type MetNoResponse = {
  properties?: {
    meta?: { updated_at?: string }
    timeseries?: Array<{
      time: string
      data?: {
        instant?: {
          details?: {
            air_temperature?: number
            relative_humidity?: number
            wind_speed?: number
          }
        }
        next_1_hours?: {
          summary?: { symbol_code?: string }
          details?: { precipitation_amount?: number }
        }
        next_6_hours?: {
          summary?: { symbol_code?: string }
          details?: { precipitation_amount?: number }
        }
      }
    }>
  }
}

async function fetchMetNorway(
  stadium: VerifiedStadium,
  targetIso?: string,
): Promise<StadiumForecast | null> {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${stadium.lat.toFixed(4)}&lon=${stadium.lon.toFixed(4)}`
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Parliabet/3.0 https://parliabet.app',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  })
  if (!res.ok) return null
  const json = (await res.json()) as MetNoResponse
  const series = json.properties?.timeseries
  if (!Array.isArray(series) || series.length === 0) return null

  const targetMs = targetIso ? Date.parse(targetIso) : Date.now()
  let best = series[0]
  let bestDiff = Math.abs(Date.parse(best.time) - targetMs)
  for (const point of series) {
    const ms = Date.parse(point.time)
    if (!Number.isFinite(ms)) continue
    const diff = Math.abs(ms - targetMs)
    if (diff < bestDiff) {
      best = point
      bestDiff = diff
    }
  }

  const instant = best.data?.instant?.details
  if (typeof instant?.air_temperature !== 'number') return null
  const windKmh = Number(((instant.wind_speed ?? 0) * 3.6).toFixed(1))
  const humidity = typeof instant.relative_humidity === 'number' ? Math.round(instant.relative_humidity) : null
  const precip =
    best.data?.next_1_hours?.details?.precipitation_amount ??
    best.data?.next_6_hours?.details?.precipitation_amount ??
    null
  const symbol =
    best.data?.next_1_hours?.summary?.symbol_code ??
    best.data?.next_6_hours?.summary?.symbol_code ??
    'partlycloudy_day'
  const mapped = mapMetSymbol(symbol, windKmh)

  return {
    stadiumId: stadium.id,
    stadiumName: stadium.name,
    city: stadium.city,
    country: stadium.country,
    region: stadium.region,
    lat: stadium.lat,
    lon: stadium.lon,
    forecastTime: best.time,
    updatedAt: json.properties?.meta?.updated_at ?? new Date().toISOString(),
    temperatureC: Number(instant.air_temperature.toFixed(1)),
    apparentTemperatureC: computeApparentTemp(instant.air_temperature, windKmh, humidity),
    precipitationMm: typeof precip === 'number' ? Number(precip.toFixed(1)) : null,
    windSpeedKmh: windKmh,
    humidityPct: humidity,
    condition: mapped.condition,
    conditionLabel: mapped.label,
    provider: 'MET Norway',
    providerAttribution: 'MET Norway Locationforecast 2.0 (CC BY 4.0)',
    providerUrl: 'https://api.met.no/',
    cached: false,
    affectsPredictionModel: false,
  }
}

type OpenMeteoResponse = {
  current?: {
    time?: string
    temperature_2m?: number
    apparent_temperature?: number
    relative_humidity_2m?: number
    precipitation?: number
    weather_code?: number
    wind_speed_10m?: number
  }
}

async function fetchOpenMeteoFallback(stadium: VerifiedStadium): Promise<StadiumForecast | null> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${stadium.lat.toFixed(4)}&longitude=${stadium.lon.toFixed(4)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=Africa/Johannesburg`
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Parliabet/3.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  })
  if (!res.ok) return null
  const json = (await res.json()) as OpenMeteoResponse
  const cur = json.current
  if (!cur || typeof cur.temperature_2m !== 'number') return null
  const windKmh = Number((cur.wind_speed_10m ?? 0).toFixed(1))
  const mapped = mapWmoCode(cur.weather_code ?? 0, windKmh)

  return {
    stadiumId: stadium.id,
    stadiumName: stadium.name,
    city: stadium.city,
    country: stadium.country,
    region: stadium.region,
    lat: stadium.lat,
    lon: stadium.lon,
    forecastTime: cur.time ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    temperatureC: Number(cur.temperature_2m.toFixed(1)),
    apparentTemperatureC:
      typeof cur.apparent_temperature === 'number'
        ? Number(cur.apparent_temperature.toFixed(1))
        : null,
    precipitationMm: typeof cur.precipitation === 'number' ? Number(cur.precipitation.toFixed(1)) : null,
    windSpeedKmh: windKmh,
    humidityPct: typeof cur.relative_humidity_2m === 'number' ? Math.round(cur.relative_humidity_2m) : null,
    condition: mapped.condition,
    conditionLabel: mapped.label,
    provider: 'Open-Meteo',
    providerAttribution: 'Open-Meteo (fallback · dev/research use)',
    providerUrl: 'https://open-meteo.com/',
    cached: false,
    affectsPredictionModel: false,
  }
}

export async function getStadiumWeather(
  stadium: VerifiedStadium,
  targetIso?: string,
): Promise<StadiumForecast | null> {
  const bucketKey = targetIso ? `${stadium.id}:${targetIso.slice(0, 13)}` : `${stadium.id}:now`
  const cache = readCache()
  const hit = cache[bucketKey]
  if (hit && hit.expiresAt > Date.now()) {
    return { ...hit.forecast, cached: true }
  }

  const pending = inFlight.get(bucketKey)
  if (pending) return pending

  const job = (async () => {
    let forecast: StadiumForecast | null = null
    try {
      forecast = await fetchMetNorway(stadium, targetIso)
    } catch {
      forecast = null
    }
    if (!forecast) {
      try {
        forecast = await fetchOpenMeteoFallback(stadium)
      } catch {
        forecast = null
      }
    }
    if (forecast) {
      const current = readCache()
      current[bucketKey] = {
        expiresAt: Date.now() + CACHE_TTL_MS,
        forecast,
      }
      writeCache(current)
    } else if (hit) {
      return { ...hit.forecast, cached: true }
    }
    return forecast
  })().finally(() => {
    inFlight.delete(bucketKey)
  })

  inFlight.set(bucketKey, job)
  return job
}

export async function getFeaturedStadiumWeather(
  ids?: string[],
): Promise<StadiumForecast[]> {
  const list = ids?.length
    ? VERIFIED_STADIUMS.filter((s) => ids.includes(s.id))
    : VERIFIED_STADIUMS.slice(0, 12)
  const settled = await Promise.allSettled(list.map((s) => getStadiumWeather(s)))
  return settled
    .filter((r): r is PromiseFulfilledResult<StadiumForecast | null> => r.status === 'fulfilled' && r.value !== null)
    .map((r) => r.value as StadiumForecast)
}
