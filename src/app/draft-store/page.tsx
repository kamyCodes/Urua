import type { Metadata } from 'next'
import { DraftStoreBuilder } from '@/features/onboarding/components/DraftStoreBuilder'

export const metadata: Metadata = {
  title: 'Build your store',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function DraftStorePage() {
  return <DraftStoreBuilder />
}
