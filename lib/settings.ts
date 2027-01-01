'use client'

import { useCallback, useEffect, useState } from 'react'

export type HeaderTheme = 'dark' | 'light'
export type MarketView = 'banker' | 'plus1'
export type OddsFormat = 'decimal' | 'fractional'
export type VisualMode = 'immersive' | 'balanced' | 'performance'

export type AppSettings = {
  headerTheme: HeaderTheme
  defaultLeague: string
  defaultMarketView: MarketView
  oddsFormat: OddsFormat
  notifyNewCard: boolean
  notifyBanker70: boolean
  visualMode: VisualMode
  lowDataMode: boolean
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  headerTheme: 'light',
  defaultLeague: 'all',
  defaultMarketView: 'banker',
  oddsFormat: 'decimal',
  notifyNewCard: true,
  notifyBanker70: false,
  visualMode: 'balanced',
  lowDataMode: false,
}

const STORAGE_KEY = 'parliabet.app-settings.v1'
const CHANGE_EVENT = 'parliabet:settings-change'

function readStoredSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_APP_SETTINGS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_APP_SETTINGS
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    const visualMode: VisualMode =
      parsed.visualMode === 'immersive' ||
      parsed.visualMode === 'performance' ||
      parsed.visualMode === 'balanced'
        ? parsed.visualMode
        : DEFAULT_APP_SETTINGS.visualMode
    return {
      headerTheme: parsed.headerTheme === 'dark' ? 'dark' : 'light',
      defaultLeague:
        typeof parsed.defaultLeague === 'string' && parsed.defaultLeague.length > 0
          ? parsed.defaultLeague
          : 'all',
      defaultMarketView: parsed.defaultMarketView === 'plus1' ? 'plus1' : 'banker',
      oddsFormat: parsed.oddsFormat === 'fractional' ? 'fractional' : 'decimal',
      notifyNewCard:
        typeof parsed.notifyNewCard === 'boolean'
          ? parsed.notifyNewCard
          : DEFAULT_APP_SETTINGS.notifyNewCard,
      notifyBanker70:
        typeof parsed.notifyBanker70 === 'boolean'
          ? parsed.notifyBanker70
          : DEFAULT_APP_SETTINGS.notifyBanker70,
      visualMode,
      lowDataMode:
        typeof parsed.lowDataMode === 'boolean'
          ? parsed.lowDataMode
          : DEFAULT_APP_SETTINGS.lowDataMode,
    }
  } catch {
    return DEFAULT_APP_SETTINGS
  }
}

export function writeAppSettings(next: AppSettings) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: next }))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearAppSettings() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    window.dispatchEvent(
      new CustomEvent(CHANGE_EVENT, { detail: DEFAULT_APP_SETTINGS }),
    )
  } catch {
    // Ignore storage errors
  }
}

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setSettings(readStoredSettings())
    setHydrated(true)

    const onCustom = (event: Event) => {
      const detail = (event as CustomEvent<AppSettings>).detail
      setSettings(detail ?? readStoredSettings())
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setSettings(readStoredSettings())
      }
    }

    window.addEventListener(CHANGE_EVENT, onCustom)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(CHANGE_EVENT, onCustom)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    const merged: AppSettings = { ...readStoredSettings(), ...patch }
    setSettings(merged)
    writeAppSettings(merged)
  }, [])

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_APP_SETTINGS)
    clearAppSettings()
  }, [])

  return { settings, hydrated, updateSettings, resetSettings }
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const temp = y
    y = x % y
    x = temp
  }
  return x || 1
}

export function formatOddsFromDecimal(
  decimalOdds: number,
  format: OddsFormat,
): string {
  if (!Number.isFinite(decimalOdds) || decimalOdds <= 1.001) {
    return format === 'fractional' ? '1/100' : '1.01'
  }
  if (format === 'decimal') {
    return decimalOdds.toFixed(2)
  }

  const profit = decimalOdds - 1
  const denominators = [1, 2, 4, 5, 8, 10, 20, 25, 50, 100]
  let bestNum = Math.max(1, Math.round(profit))
  let bestDen = 1
  let bestErr = Number.POSITIVE_INFINITY

  for (const den of denominators) {
    const num = Math.max(1, Math.round(profit * den))
    const err = Math.abs(num / den - profit)
    if (err < bestErr) {
      bestErr = err
      bestNum = num
      bestDen = den
      if (err < 0.004) break
    }
  }

  const divisor = gcd(bestNum, bestDen)
  return `${bestNum / divisor}/${bestDen / divisor}`
}

export function formatFairOdds(
  probability: number,
  format: OddsFormat,
): string {
  if (!Number.isFinite(probability) || probability <= 0) {
    return '—'
  }
  return formatOddsFromDecimal(1 / probability, format)
}
