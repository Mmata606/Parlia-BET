'use client'

import { useRef, useState } from 'react'
import { useAppSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'

/**
 * Lightweight GPU-accelerated perspective tilt wrapper.
 * Automatically disables pointer tilt in Performance mode, on touch devices,
 * and when prefers-reduced-motion is enabled.
 */
export function TiltCard({
  children,
  className,
  maxTilt = 4,
}: {
  children: React.ReactNode
  className?: string
  maxTilt?: number
}) {
  const { settings } = useAppSettings()
  const ref = useRef<HTMLDivElement>(null)
  const [transform, setTransform] = useState<string>('')

  const tiltEnabled = settings.visualMode === 'immersive'

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || event.pointerType === 'touch') return
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    const rotateY = px * maxTilt * 2
    const rotateX = -py * maxTilt * 2
    setTransform(
      `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(0)`,
    )
  }

  const handlePointerLeave = () => {
    if (transform) setTransform('')
  }

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={tiltEnabled && transform ? { transform } : undefined}
      className={cn('tilt-card', className)}
    >
      {children}
    </div>
  )
}
