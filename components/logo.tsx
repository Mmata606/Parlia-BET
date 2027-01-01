import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Logo({
  tone = 'light',
  href = '/',
  prefetch,
}: {
  tone?: 'light' | 'dark'
  href?: string
  prefetch?: boolean
}) {
  const wordmark = (
    <Image
      src={tone === 'dark' ? '/parliabet-logo.svg' : '/parliabet-logo-light.svg'}
      alt="ParliaBet"
      width={460}
      height={130}
      draggable={false}
      priority
      className={cn('h-8 w-auto sm:h-9')}
    />
  )

  return (
    <Link
      href={href}
      prefetch={prefetch}
      aria-label="PARLIABET home"
      className="group inline-flex shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
    >
      {wordmark}
    </Link>
  )
}
