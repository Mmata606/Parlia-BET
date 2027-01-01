'use client'

import { useCallback, useEffect, useState } from 'react'

export type SavedMatchItem = {
  id: string
  homeName: string
  awayName: string
  leagueShortName: string
  date: string
  savedAt: string
}

const STORAGE_KEY = 'parliabet.saved-matches.v1'
const CHANGE_EVENT = 'parliabet:saved-matches-change'

function readSaved(): SavedMatchItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeSaved(items: SavedMatchItem[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: items }))
  } catch {
    // ignore storage errors
  }
}

export function useSavedMatches() {
  const [items, setItems] = useState<SavedMatchItem[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setItems(readSaved())
    setHydrated(true)
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<SavedMatchItem[]>).detail
      setItems(detail ?? readSaved())
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setItems(readSaved())
    }
    window.addEventListener(CHANGE_EVENT, onCustom)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(CHANGE_EVENT, onCustom)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const toggleSave = useCallback((match: Omit<SavedMatchItem, 'savedAt'>) => {
    const current = readSaved()
    const exists = current.some((i) => i.id === match.id)
    const next = exists
      ? current.filter((i) => i.id !== match.id)
      : [{ ...match, savedAt: new Date().toISOString() }, ...current].slice(0, 60)
    setItems(next)
    writeSaved(next)
    return !exists
  }, [])

  const removeSaved = useCallback((id: string) => {
    const next = readSaved().filter((i) => i.id !== id)
    setItems(next)
    writeSaved(next)
  }, [])

  const clearAll = useCallback(() => {
    setItems([])
    writeSaved([])
  }, [])

  const isSaved = useCallback((id: string) => items.some((i) => i.id === id), [items])

  return { items, hydrated, toggleSave, removeSaved, clearAll, isSaved }
}
