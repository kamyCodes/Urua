import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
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

  return (
    <div className="min-h-dvh bg-background text-foreground" style={accentCssVars(shop.accent)}>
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

          {productCount > 0 ? (
            <CollectionBrowser products={shop.products} slug={shop.slug} shopName={shop.name} />
          ) : (
            <EmptyCollection shop={shop} chatUrl={chatUrl} />
          )}
        </section>

        <HowToOrder shopName={shop.name} />
        <ShopFaq shop={shop} chatUrl={chatUrl} />
      </main>

      <ShopFooter />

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
            className="shop-cta inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold sm:w-auto"
          >
            <WhatsAppIcon size={18} />
            Chat on WhatsApp
          </TapToChat>
        </div>
      </div>
    </div>
  )
}
