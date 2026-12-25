import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { DashboardShell } from '@/features/dashboard/components/DashboardShell'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { getUnreadVendorThreadCount } from '@/lib/data/chat'
import { getSiteUrl } from '@/lib/site'
import { storagePublicUrl } from '@/lib/supabase/storage'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

// Vendor pages depend on the request session. Always render them on the server, never prerender at build time.
export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/dashboard')

  const storefront = await getStorefrontForOwner(user.id)
  if (!storefront) redirect('/onboarding')
  const unreadMessageCount = await getUnreadVendorThreadCount(storefront.id)

  const siteHost = getSiteUrl().replace(/^https?:\/\//, '')

  return (
    <DashboardShell
      userEmail={user.email ?? ''}
      unreadMessageCount={unreadMessageCount}
      siteHost={siteHost}
      storefront={{
        name: storefront.name,
        slug: storefront.slug,
        accent: storefront.accent,
        logoUrl: storagePublicUrl(storefront.logoPath),
      }}
    >
      {children}
    </DashboardShell>
  )
}
