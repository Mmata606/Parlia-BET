'use client'

import { useEffect, useState } from 'react'
import type { VerifiedPlayerImage } from '@/lib/players/types'
import { PlayerAvatar } from './player-avatar'

const clientPhotoCache = new Map<string, VerifiedPlayerImage | null>()
const clientInFlight = new Map<string, Promise<VerifiedPlayerImage | null>>()

function loadPhoto(name: string, club?: string): Promise<VerifiedPlayerImage | null> {
  const key = `${name.toLowerCase()}::${(club ?? '').toLowerCase()}`
  if (clientPhotoCache.has(key)) return Promise.resolve(clientPhotoCache.get(key) ?? null)
  const existing = clientInFlight.get(key)
  if (existing) return existing

  const params = new URLSearchParams({ name })
  if (club) params.set('club', club)
  const promise = fetch(`/api/players/photo?${params.toString()}`)
    .then(async (res) => {
      if (!res.ok) return null
      const data = (await res.json()) as { image?: VerifiedPlayerImage }
      const img = data.image?.verified && data.image.url ? data.image : null
      clientPhotoCache.set(key, img)
      return img
    })
    .catch(() => {
      clientPhotoCache.set(key, null)
      return null
    })
    .finally(() => {
      clientInFlight.delete(key)
    })

  clientInFlight.set(key, promise)
  return promise
}

export function LazyPlayerAvatar({
  name,
  club,
  size = 'md',
  shape = 'circle',
  className,
  ringClassName,
}: {
  name: string
  club?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero'
  shape?: 'circle' | 'rounded' | 'card'
  className?: string
  ringClassName?: string
}) {
  const key = `${name.toLowerCase()}::${(club ?? '').toLowerCase()}`
  const [image, setImage] = useState<VerifiedPlayerImage | null>(
    () => clientPhotoCache.get(key) ?? null,
  )

  useEffect(() => {
    let active = true
    if (clientPhotoCache.has(key)) {
      setImage(clientPhotoCache.get(key) ?? null)
      return
    }
    loadPhoto(name, club).then((img) => {
      if (active) setImage(img)
    })
    return () => {
      active = false
    }
  }, [key, name, club])

  return (
    <PlayerAvatar
      name={name}
      image={image}
      size={size}
      shape={shape}
      className={className}
      ringClassName={ringClassName}
    />
  )
}
