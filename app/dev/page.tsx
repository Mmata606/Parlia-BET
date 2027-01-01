import type { Metadata } from 'next'
import { DevConsole } from '@/components/dev/dev-console'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Console',
  robots: {
    index: false,
    follow: false,
  },
}

export default function DevPage() {
  return (
    <main className="min-h-screen bg-background">
      <DevConsole />
    </main>
  )
}
