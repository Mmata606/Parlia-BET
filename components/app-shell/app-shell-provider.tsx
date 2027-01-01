'use client'

import { Suspense, useEffect } from 'react'
import { useAppSettings } from '@/lib/settings'
import { BottomNav } from './bottom-nav'
import { DesktopSidebar } from './desktop-sidebar'
import { DrawerProvider } from './drawer-context'
import { PageTransitionOverlay } from './page-transition'

function VisualModeSync() {
  const { settings } = useAppSettings()

  useEffect(() => {
    const root = document.documentElement
    root.dataset.visualMode = settings.visualMode
    root.dataset.lowData = settings.lowDataMode ? 'true' : 'false'
  }, [settings.visualMode, settings.lowDataMode])

  return null
}

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  return (
    <DrawerProvider>
      <VisualModeSync />
      <Suspense fallback={null}>
        <PageTransitionOverlay />
      </Suspense>
      <div className="flex min-h-screen w-full overflow-x-clip">
        <DesktopSidebar />
        <div className="min-w-0 flex-1 pb-24 lg:pb-0">{children}</div>
      </div>
      <BottomNav />
    </DrawerProvider>
  )
}
