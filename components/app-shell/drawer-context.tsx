'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react'

type DrawerContextValue = {
  open: boolean
  setOpen: (next: boolean) => void
  openDrawer: (trigger?: HTMLElement | null) => void
  closeDrawer: () => void
  lastTriggerRef: RefObject<HTMLElement | null>
}

const DrawerContext = createContext<DrawerContextValue | null>(null)

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const lastTriggerRef = useRef<HTMLElement | null>(null)

  const openDrawer = useCallback((trigger?: HTMLElement | null) => {
    if (trigger) lastTriggerRef.current = trigger
    setOpen(true)
  }, [])

  const closeDrawer = useCallback(() => {
    setOpen(false)
  }, [])

  const value = useMemo(
    () => ({ open, setOpen, openDrawer, closeDrawer, lastTriggerRef }),
    [open, openDrawer, closeDrawer],
  )

  return <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>
}

export function useDrawer() {
  const ctx = useContext(DrawerContext)
  if (!ctx) {
    throw new Error('useDrawer must be used inside DrawerProvider')
  }
  return ctx
}
