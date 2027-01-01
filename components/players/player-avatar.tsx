'use client'

import { useState } from 'react'
import { initialsOf } from '@/lib/ratings'
import type { VerifiedPlayerImage } from '@/lib/players/types'
import { cn } from '@/lib/utils'

const SIZE_CLASSES = {
  xs: 'size-7 text-[9px]',
  sm: 'size-9 text-[10px]',
  md: 'size-12 text-xs',
  lg: 'size-16 text-sm',
  xl: 'size-24 text-lg',
  hero: 'size-32 sm:size-40 text-2xl',
} as const

export function NeutralSilhouette({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={`${name} neutral silhouette`}
      className={cn(
        'relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#17261d] to-[#0c1510] text-paper/70',
        className,
      )}
    >
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="h-[82%] w-[82%] text-paper/20"
        fill="currentColor"
      >
        <circle cx="32" cy="22" r="11" />
        <path d="M12 58c0-11 9-18 20-18s20 7 20 18v2H12v-2z" />
      </svg>
      <span className="sr-only">{initialsOf(name)}</span>
    </span>
  )
}

export function PlayerAvatar({
  name,
  image,
  size = 'md',
  shape = 'circle',
  priority = false,
  className,
  ringClassName,
}: {
  name: string
  image?: Pick<VerifiedPlayerImage, 'url' | 'source' | 'kind' | 'verified' | 'attribution'> | null
  size?: keyof typeof SIZE_CLASSES
  shape?: 'circle' | 'rounded' | 'card'
  priority?: boolean
  className?: string
  ringClassName?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const validUrl =
    image?.verified && image.url && image.url !== failedUrl ? image.url : null
  const isCutout = image?.kind === 'cutout'

  const shapeClass =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'rounded'
        ? 'rounded-2xl'
        : 'rounded-2xl'

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-paper/15 bg-[#111c15]',
        SIZE_CLASSES[size],
        shapeClass,
        ringClassName,
        className,
      )}
      title={
        validUrl && image?.attribution
          ? `${name} — ${image.attribution}`
          : `${name} (neutral fallback)`
      }
    >
      {validUrl ? (
        <img
          src={validUrl}
          alt={name}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(validUrl)}
          className={cn(
            'h-full w-full transition-opacity duration-200',
            isCutout ? 'object-contain object-bottom p-0.5' : 'object-cover object-top',
          )}
        />
      ) : (
        <NeutralSilhouette name={name} />
      )}
    </span>
  )
}
