import type { Metadata } from 'next'
import { WirePageShell } from '@/components/pni/wire-page-shell'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Saved & Followed — Insider Wire',
  description: 'Your bookmarked football articles and updates for clubs you follow.',
}

export default async function WireSavedPage() {
  return (
    <WirePageShell
      viewMode="saved"
      eyebrow="Insider Wire · Saved & Followed"
      title="Your reading list."
      description="Bookmarked articles and headlines matched to the teams you follow — saved privately on this device."
    />
  )
}
