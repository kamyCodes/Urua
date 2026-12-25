import type { Metadata } from 'next'
import { ChevronLeft, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ShopAvatar } from '@/components/ShopAvatar'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { PageViewTracker } from '@/features/events/components/PageViewTracker'
import { TapToChat } from '@/features/events/components/TapToChat'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { ProductCard } from '@/features/storefront/components/ProductCard'
import { ProductGallery } from '@/features/storefront/components/ProductGallery'
import { ShopFooter, ShopTopBar } from '@/features/storefront/components/ShopChrome'
import { buildProductMetadata } from '@/features/storefront/metadata'
import { getPublicStorefrontBySlug } from '@/lib/data/storefronts'
import { formatNaira } from '@/lib/format'
import { accentCssVars } from '@/lib/palette'
import { getSiteUrl } from '@/lib/site'
import { responsiveImage } from '@/lib/supabase/storage'
import { buildWhatsAppUrl, productEnquiryMessage } from '@/lib/whatsapp'

interface ProductPageProps {
  params: Promise<{ slug: string; productId: string }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug, productId } = await params
  const shop = await getPublicStorefrontBySlug(slug)
  if (!shop) return { title: 'Shop not found', robots: { index: false, follow: false } }
  const product = shop.products.find((item) => item.id === productId)
  if (!product) return { title: 'Product not found', robots: { index: false, follow: false } }
  return buildProductMetadata(shop, product.id, product.name, product.description)
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug, productId } = await params
  const shop = await getPublicStorefrontBySlug(slug)
  if (!shop) notFound()

  const product = shop.products.find((item) => item.id === productId)
  if (!product) notFound()

  const chatUrl = buildWhatsAppUrl(shop.whatsappNumber, productEnquiryMessage(product.name))
  const more = shop.products.filter((item) => item.id !== product.id).slice(0, 4)
  const siteUrl = getSiteUrl()
  const storefrontUrl = `${siteUrl}/s/${shop.slug}`
  const productUrl = `${storefrontUrl}/p/${product.id}`
  const cover = product.images[0]
  const image = cover ? responsiveImage(cover) : null
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.name,
        description: product.description || `Ask ${shop.name} about ${product.name} on WhatsApp.`,
        image: image?.lg ? [image.lg] : undefined,
        sku: product.id,
        brand: {
          '@type': 'Brand',
          name: shop.name,
        },
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'NGN',
          price: product.priceNaira,
          availability: product.inStock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          seller: {
            '@type': 'Organization',
            name: shop.name,
          },
        },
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
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: productUrl,
          },
        ],
      },
    ],
  }

  return (
    <div className="min-h-dvh bg-cream text-ink" style={accentCssVars(shop.accent)}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <PageViewTracker slug={shop.slug} productId={product.id} />
      <ShopTopBar />

      <main id="main" className="mx-auto max-w-6xl px-5 pb-10 pt-3 sm:px-8 sm:pt-5">
        <Breadcrumb className="flex min-h-12 items-center">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={`/s/${shop.slug}`} className="inline-flex items-center gap-1 font-semibold">
                  <ChevronLeft aria-hidden="true" size={16} />
                  <span className="max-w-[40vw] truncate">{shop.name}</span>
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="max-w-[40vw] truncate">{product.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="mt-3 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-12">
          <ProductGallery
            images={product.images}
            productName={product.name}
            shopName={shop.name}
            soldOut={!product.inStock}
          />

          <div className="lg:sticky lg:top-8">
            <div className="flex items-center gap-3">
              <ShopAvatar name={shop.name} logoPath={shop.logoPath} accent={shop.accent} size="sm" />
              <Link
                href={`/s/${shop.slug}`}
                className="inline-flex min-h-12 items-center text-sm font-semibold underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
              >
                Visit {shop.name}
              </Link>
            </div>

            <h1 className="display mt-3 break-words text-[2.2rem] leading-[1.02] sm:text-[2.75rem]">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums sm:text-[1.75rem]">
                {formatNaira(product.priceNaira)}
              </p>
              {product.inStock ? (
                <Badge variant="outline" className="h-7 gap-1.5 border-transparent bg-success-soft px-3 text-success">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                  In stock
                </Badge>
              ) : (
                <Badge className="h-7 px-3">Sold out</Badge>
              )}
              {product.images.length > 1 ? (
                <Badge variant="secondary" className="h-7 px-3">
                  {product.images.length} photos
                </Badge>
              ) : null}
            </div>

            {product.description ? (
              <p className="mt-5 whitespace-pre-line break-words text-base leading-relaxed text-ink/70">
                {product.description}
              </p>
            ) : (
              <p className="mt-5 text-base leading-relaxed text-muted">
                Message {shop.name} on WhatsApp for details, sizes or availability.
              </p>
            )}

            <div className="mt-7 hidden lg:block">
              <TapToChat
                href={chatUrl}
                slug={shop.slug}
                productId={product.id}
                className="shop-cta flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-base font-semibold"
              >
                <WhatsAppIcon size={21} />
                {product.inStock ? 'Ask about this on WhatsApp' : 'Ask if it is back on WhatsApp'}
              </TapToChat>
              <Link
                href={`/messages/start?slug=${encodeURIComponent(shop.slug)}&product=${encodeURIComponent(product.id)}`}
                className="mt-2 flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full border border-line px-6 text-base font-semibold"
              >
                <MessageCircle aria-hidden="true" size={21} />
                Chat in Urua
              </Link>
              <p className="mt-3 text-center text-xs leading-relaxed text-muted">
                You&apos;ll chat directly with {shop.name} on WhatsApp. No payment is taken on Urua.
              </p>
            </div>

            <Separator className="mt-7" />

            <Accordion type="single" collapsible defaultValue="order">
              <AccordionItem value="order">
                <AccordionTrigger className="py-4 text-sm font-semibold">How to order</AccordionTrigger>
                <AccordionContent className="leading-relaxed text-muted-foreground">
                  Tap the WhatsApp button. Your message already names {product.name}, so {shop.name} can
                  confirm availability, sizes and colours straight away.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="payment">
                <AccordionTrigger className="py-4 text-sm font-semibold">Payment &amp; delivery</AccordionTrigger>
                <AccordionContent className="leading-relaxed text-muted-foreground">
                  You pay {shop.name} directly and agree on delivery or pickup in the chat. Urua never takes
                  payment.
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <Card size="sm" className="mt-6 bg-shop-soft ring-0">
              <CardHeader className="grid-cols-[auto_1fr_auto] items-center gap-3 px-4">
                <ShopAvatar name={shop.name} logoPath={shop.logoPath} accent={shop.accent} size="md" />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <CardTitle className="truncate font-semibold">{shop.name}</CardTitle>
                  <CardDescription className="whitespace-normal break-words leading-relaxed">
                    {shop.bio || `${shop.products.length} pieces in the shop`}
                  </CardDescription>
                </div>
                <Button asChild variant="outline" className="h-10 rounded-full bg-card px-4">
                  <Link href={`/s/${shop.slug}`}>Visit shop</Link>
                </Button>
              </CardHeader>
            </Card>
          </div>
        </div>

        {more.length > 0 ? (
          <section aria-labelledby="more-title" className="mt-14 border-t border-black/[0.08] pt-8">
            <div className="flex items-end justify-between gap-4">
              <h2 id="more-title" className="display text-[1.8rem] sm:text-[2.1rem]">
                More from {shop.name}
              </h2>
              <Link
                href={`/s/${shop.slug}`}
                className="inline-flex min-h-12 shrink-0 items-center text-sm font-semibold underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
              >
                See all
              </Link>
            </div>
            <ul className="mt-5 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
              {more.map((item) => (
                <ProductCard key={item.id} product={item} slug={shop.slug} shopName={shop.name} />
              ))}
            </ul>
          </section>
        ) : null}
      </main>

      <ShopFooter slug={shop.slug} />

      <div aria-hidden="true" className="h-28" />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
        <div className="pointer-events-auto mx-auto flex max-w-2xl items-center gap-3 rounded-[28px] border border-black/10 bg-cream/95 p-2 shadow-float backdrop-blur-md sm:rounded-full">
          <div className="hidden min-w-0 flex-1 pl-4 sm:block">
            <p className="truncate text-sm font-semibold">{product.name}</p>
            <p className="mt-0.5 text-xs font-semibold tabular-nums text-ink/60">
              {product.inStock ? formatNaira(product.priceNaira) : 'Sold out — ask when it returns'}
            </p>
          </div>
          <TapToChat
            href={chatUrl}
            slug={shop.slug}
            productId={product.id}
            className="shop-cta inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold"
          >
            <WhatsAppIcon size={18} />
            <span className="sm:hidden">
              {product.inStock ? 'Ask about this on WhatsApp' : 'Ask about restock'}
            </span>
            <span className="hidden sm:inline">
              {product.inStock ? 'Ask on WhatsApp' : 'Ask about restock'}
            </span>
          </TapToChat>
          <Link
            href={`/messages/start?slug=${encodeURIComponent(shop.slug)}&product=${encodeURIComponent(product.id)}`}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-cream text-ink sm:w-auto sm:px-4"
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
