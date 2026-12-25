import Link from 'next/link'
import { MapPin, PackageCheck } from 'lucide-react'
import { ShopAvatar } from '@/components/ShopAvatar'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { Badge } from '@/components/ui/badge'
import { TapToChat } from '@/features/events/components/TapToChat'
import { ShareShopButton } from '@/features/storefront/components/ShareShopButton'
import { formatNaira } from '@/lib/format'
import { responsiveImage } from '@/lib/supabase/storage'
import type { Product, PublicStorefront } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ShopHeaderProps {
  shop: PublicStorefront
  chatUrl: string
}

/** Public storefront hero: identity, quick facts and a collage of the vendor's own photos. */
export function ShopHeader({ shop, chatUrl }: ShopHeaderProps) {
  const productCount = shop.products.length
  const inStockCount = shop.products.filter((product) => product.inStock).length
  const prices = shop.products.map((product) => product.priceNaira).filter((price) => price > 0)
  const lowestPrice = prices.length > 0 ? Math.min(...prices) : null
  const featured = shop.products.filter((product) => product.images.length > 0).slice(0, 3)

  return (
    <header className="border-b border-border bg-shop-soft">
      <div
        className={cn(
          'mx-auto grid max-w-6xl gap-10 px-5 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-12',
          featured.length > 0 && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-center lg:gap-14',
        )}
      >
        <div className="flex min-w-0 flex-col reveal">
          <div className="flex items-center gap-4">
            <ShopAvatar
              name={shop.name}
              logoPath={shop.logoPath}
              accent={shop.accent}
              size="xl"
              priority
              className="shadow-card ring-4 ring-card"
            />
            <div className="flex flex-col items-start gap-2">
              <Badge variant="outline" className="h-7 gap-1.5 bg-card px-3 text-xs font-semibold">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-shop" />
                Open on WhatsApp
              </Badge>
              <p className="text-xs font-medium text-muted-foreground">Order directly from the vendor</p>
            </div>
          </div>

          <h1 className="display mt-6 text-balance break-words text-[2.6rem] sm:text-[3.5rem] lg:text-[4rem]">
            {shop.name}
          </h1>

          {shop.bio ? (
            <p className="mt-4 max-w-xl text-pretty text-base leading-relaxed text-foreground/75 sm:text-lg">
              {shop.bio}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <TapToChat
              href={chatUrl}
              slug={shop.slug}
              className="shop-cta inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold"
            >
              <WhatsAppIcon size={18} />
              Chat on WhatsApp
            </TapToChat>
            <ShareShopButton shopName={shop.name} />
          </div>

          {shop.serviceArea || shop.publicContactEmail || shop.deliveryInfo ? (
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
              {shop.serviceArea ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin aria-hidden="true" size={14} />
                  {shop.serviceArea}
                </span>
              ) : null}
              {shop.publicContactEmail ? (
                <a
                  href={`mailto:${shop.publicContactEmail}`}
                  className="underline underline-offset-2"
                >
                  Email the shop
                </a>
              ) : null}
              {shop.deliveryInfo ? (
                <span className="inline-flex items-center gap-1">
                  <PackageCheck aria-hidden="true" size={14} />
                  Delivery or pickup details below
                </span>
              ) : null}
            </div>
          ) : null}

          <dl className="mt-8 grid max-w-lg grid-cols-3 divide-x divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
            <ShopFact label="Pieces" value={productCount > 0 ? String(productCount) : 'Soon'} />
            <ShopFact label="In stock" value={productCount > 0 ? String(inStockCount) : '—'} />
            <ShopFact label="From" value={lowestPrice !== null ? formatNaira(lowestPrice) : '—'} />
          </dl>
        </div>

        {featured.length > 0 ? <HeroCollage products={featured} slug={shop.slug} shopName={shop.name} /> : null}
      </div>
    </header>
  )
}

function ShopFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-4 py-3.5">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{label}</dt>
      <dd className="truncate text-lg font-semibold tabular-nums tracking-[-0.03em]">{value}</dd>
    </div>
  )
}

interface HeroCollageProps {
  products: Product[]
  slug: string
  shopName: string
}

function HeroCollage({ products, slug, shopName }: HeroCollageProps) {
  return (
    <div
      className={cn(
        'reveal reveal-2 hidden aspect-[5/4] gap-3 sm:grid',
        products.length === 1 && 'grid-cols-1',
        products.length === 2 && 'grid-cols-2',
        products.length >= 3 && 'grid-cols-[1.25fr_1fr] grid-rows-2',
      )}
    >
      {products.map((product, index) => {
        const cover = product.images[0]
        const urls = cover ? responsiveImage(cover) : null
        return (
          <Link
            key={product.id}
            href={`/s/${slug}/p/${product.id}`}
            className={cn(
              'group relative overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10',
              products.length >= 3 && index === 0 && 'row-span-2',
            )}
          >
            {urls ? (
              <img
                src={urls.md}
                srcSet={urls.srcSet}
                sizes="(min-width: 1024px) 28vw, 45vw"
                alt={`${product.name} from ${shopName}`}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            ) : null}
            <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-full bg-card/90 py-1.5 pl-3.5 pr-1.5 text-xs font-semibold backdrop-blur-sm">
              <span className="truncate">{product.name}</span>
              <span className="shrink-0 rounded-full bg-shop px-2.5 py-1 tabular-nums text-shop-foreground">
                {formatNaira(product.priceNaira)}
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}
