import type { Metadata } from 'next'
import { ExternalLink } from 'lucide-react'
import { redirect } from 'next/navigation'
import { PageHeader } from '@/components/PageHeader'
import { StorefrontForm } from '@/features/storefront/components/StorefrontForm'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { formatPhoneDisplay } from '@/lib/phone'
import { getSiteUrl } from '@/lib/site'
import { storagePublicUrl } from '@/lib/supabase/storage'

export const metadata: Metadata = {
  title: 'Storefront',
}

interface StorefrontSettingsPageProps {
  searchParams: Promise<{ saved?: string }>
}

export default async function StorefrontSettingsPage({ searchParams }: StorefrontSettingsPageProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/dashboard/storefront')

  const shop = await getStorefrontForOwner(user.id)
  if (!shop) redirect('/onboarding')

  const params = await searchParams
  const siteHost = getSiteUrl().replace(/^https?:\/\//, '')

  return (
    <div>
      <PageHeader
        eyebrow="Storefront"
        title="Shop details"
        description="Update how your shop looks and how customers reach you."
        actions={
          <a
            href={`/s/${shop.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline"
          >
            <ExternalLink aria-hidden="true" size={17} />
            View shop
          </a>
        }
      />

      {params.saved === '1' ? (
        <div
          role="status"
          className="mt-6 rounded-2xl border border-success/15 bg-success-soft px-4 py-3.5 text-sm font-medium leading-relaxed text-success"
        >
          Shop updated. Your public page and WhatsApp preview now show the new details.
        </div>
      ) : null}

      <div className="mt-7">
        <StorefrontForm
          // Remount after a logo or slug save so local preview state cannot point at a replaced file.
          key={`${shop.logoPath ?? 'none'}:${shop.slug}`}
          mode="update"
          userId={user.id}
          siteHost={siteHost}
          initial={{
            name: shop.name,
            slug: shop.slug,
            bio: shop.bio,
            serviceArea: shop.serviceArea,
            deliveryInfo: shop.deliveryInfo,
            publicContactEmail: shop.publicContactEmail ?? '',
            whatsapp: formatPhoneDisplay(shop.whatsappNumber),
            accent: shop.accent,
            logoPath: shop.logoPath,
            logoUrl: storagePublicUrl(shop.logoPath),
          }}
        />
      </div>
    </div>
  )
}
