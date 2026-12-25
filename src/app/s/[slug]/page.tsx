import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { PageViewTracker } from '@/features/events/components/PageViewTracker'
import { TapToChat } from '@/features/events/components/TapToChat'
import { CollectionBrowser } from '@/features/storefront/components/CollectionBrowser'
import { EmptyCollection } from '@/features/storefront/components/EmptyCollection'
import { HowToOrder } from '@/features/storefront/components/HowToOrder'
import { ShopFooter, ShopTopBar } from '@/features/storefront/components/ShopChrome'
import { ShopFaq } from '@/features/storefront/components/ShopFaq'
import { ShopHeader } from '@/features/storefront/components/ShopHeader'
import { buildStorefrontMetadata } from '@/features/storefront/metadata'
import { getPublicStorefrontBySlug } from '@/lib/data/storefronts'
import { accentCssVars } from '@/lib/palette'
import { getSiteUrl } from '@/lib/site'
import { storagePublicUrl } from '@/lib/supabase/storage'
import { buildWhatsAppUrl, shopEnquiryMessage } from '@/lib/whatsapp'

interface StorefrontPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: StorefrontPageProps): Promise<Metadata> {
  const { slug } = await params
  const shop = await getPublicStorefrontBySlug(slug)
  if (!shop) return { title: 'Shop not found', robots: { index: false, follow: false } }
  return buildStorefrontMetadata(shop)
}

export default async function StorefrontPage({ params }: StorefrontPageProps) {
  const { slug } = await params
  const shop = await getPublicStorefrontBySlug(slug)
  if (!shop) notFound()

  const chatUrl = buildWhatsAppUrl(shop.whatsappNumber, shopEnquiryMessage())
  const productCount = shop.products.length
  const siteUrl = getSiteUrl()
  const storefrontUrl = `${siteUrl}/s/${shop.slug}`
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'OnlineStore',
        '@id': `${storefrontUrl}#store`,
        name: shop.name,
        description: shop.bio || `Browse ${shop.name} and chat on WhatsApp.`,
        url: storefrontUrl,
        ...(shop.logoPath
          ? { logo: storagePublicUrl(shop.logoPath) }
          : {}),
        areaServed: { '@type': 'Country', name: 'Nigeria' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Urua',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: shop.name,
            item: storefrontUrl,
          },
        ],
      },
    ],
  }

  return (
    <div className="min-h-dvh bg-background text-foreground" style={accentCssVars(shop.accent)}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <PageViewTracker slug={shop.slug} />
      <ShopTopBar />

      <main id="main">
        <ShopHeader shop={shop} chatUrl={chatUrl} />

        <section aria-labelledby="collection-title" className="mx-auto max-w-6xl px-5 pt-10 sm:px-8 sm:pt-14">
          <div className="mb-6 flex flex-col gap-2">
            <p className="eyebrow text-muted-foreground">The collection</p>
            <h2 id="collection-title" className="display text-[1.9rem] sm:text-[2.35rem]">
              {productCount > 0
                ? `${productCount} ${productCount === 1 ? 'piece' : 'pieces'} to choose from`
                : 'Coming soon'}
            </h2>
          </div>

          {shop.deliveryInfo ? (
            <aside className="mb-6" aria-label="Delivery and pickup information">
              <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">Delivery & pickup: </span>
              {shop.deliveryInfo}
              </p>
            </aside>
          ) : null}

          {productCount > 0 ? (
            <CollectionBrowser products={shop.products} slug={shop.slug} shopName={shop.name} />
          ) : (
            <>
              <EmptyCollection shop={shop} chatUrl={chatUrl} />
              <div className="-mt-2 flex justify-center">
                <Link
                  href={`/messages/start?slug=${encodeURIComponent(shop.slug)}`}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold"
                >
                  <MessageCircle aria-hidden="true" size={18} />
                  Chat in Urua
                </Link>
              </div>
            </>
          )}
        </section>

        <HowToOrder shopName={shop.name} />
        <ShopFaq shop={shop} chatUrl={chatUrl} />
      </main>

      <ShopFooter slug={shop.slug} />

      {/* Space so the sticky bar never covers the footer. */}
      <div aria-hidden="true" className="h-24" />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
        <div className="pointer-events-auto mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full border border-border bg-card/95 p-2 shadow-float backdrop-blur-md sm:pl-6">
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-sm font-semibold">Like something?</p>
            <p className="truncate text-xs text-muted-foreground">Chat directly with {shop.name}.</p>
          </div>
          <TapToChat
            href={chatUrl}
            slug={shop.slug}
            className="shop-cta inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold"
          >
            <WhatsAppIcon size={18} />
            Chat on WhatsApp
          </TapToChat>
          <Link
            href={`/messages/start?slug=${encodeURIComponent(shop.slug)}`}
            className="inline-flex min-h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-cream text-ink sm:w-auto sm:px-4"
            title="Chat in Urua"
          >
            <MessageCircle aria-hidden="true" size={18} />
            <span className="hidden sm:ml-2 sm:inline">Chat</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
