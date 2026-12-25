import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ShopAvatar } from '@/components/ShopAvatar'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { PageViewTracker } from '@/features/events/components/PageViewTracker'
import { TapToChat } from '@/features/events/components/TapToChat'
import { ProductCard } from '@/features/storefront/components/ProductCard'
import { ShopFooter, ShopTopBar } from '@/features/storefront/components/ShopChrome'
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
    <div className="min-h-dvh bg-cream text-ink" style={accentCssVars(shop.accent)}>
      <PageViewTracker slug={shop.slug} />
      <ShopTopBar />

      <main id="main">
        <ShopHeader shop={shop} productCount={productCount} chatUrl={chatUrl} />

        <section aria-labelledby="collection-title" className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
          {productCount > 0 ? (
            <>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow text-muted">The collection</p>
                  <h2 id="collection-title" className="display mt-2 text-[1.9rem] sm:text-[2.35rem]">
                    {productCount} {productCount === 1 ? 'piece' : 'pieces'}
                  </h2>
                </div>
                <p className="hidden pb-1 text-xs text-muted sm:block">Tap a piece to see more photos.</p>
              </div>

              <ul className="mt-5 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:mt-7 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">
                {shop.products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    slug={shop.slug}
                    shopName={shop.name}
                    priority={index < 2}
                  />
                ))}
              </ul>
            </>
          ) : (
            <div
              className="flex flex-col items-center rounded-[28px] px-6 py-14 text-center sm:py-20"
              style={{ backgroundColor: 'var(--shop-accent-soft)' }}
            >
              <ShopAvatar name={shop.name} logoPath={shop.logoPath} accent={shop.accent} size="lg" />
              <h2 id="collection-title" className="display mt-5 text-[1.9rem] sm:text-[2.3rem]">
                New pieces are on the way.
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink/65 sm:text-base">
                {shop.name} is setting up the shop. Message on WhatsApp to ask what&apos;s available today.
              </p>
              <TapToChat
                href={chatUrl}
                slug={shop.slug}
                className="shop-cta mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold"
              >
                <WhatsAppIcon size={18} />
                Ask on WhatsApp
              </TapToChat>
            </div>
          )}
        </section>
      </main>

      <ShopFooter />

      {/* Space so the sticky bar never covers the footer. */}
      <div aria-hidden="true" className="h-24" />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
        <div className="pointer-events-auto mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full border border-black/10 bg-cream/95 p-2 shadow-float backdrop-blur-md sm:pl-6">
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-sm font-semibold">Like something?</p>
            <p className="truncate text-xs text-muted">Chat directly with {shop.name}.</p>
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
