import type { Metadata } from 'next'
import { WirePageShell } from '@/components/pni/wire-page-shell'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Insider Wire — Football News, Transfers & Squad Updates',
  description:
    'Multi-source international and South African football news, clustered and linked to original publishers.',
}

export default async function WirePage() {
  return (
    <WirePageShell
      viewMode="all"
      eyebrow="Insider Wire"
      title="Headlines, as reported."
      description="International, African and South African football coverage grouped by story with source verification. Original publishers are always linked."
    />
  )
}
