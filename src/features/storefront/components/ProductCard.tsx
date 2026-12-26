import { ArrowUpRight, Images, Package } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { formatNaira } from '@/lib/format'
import { marketplaceCategoryLabel } from '@/lib/marketplace'
import { responsiveImage } from '@/lib/supabase/storage'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ProductCardProps {
  product: Product
  slug: string
  shopName: string
  serviceArea?: string
  /** First row of the grid loads eagerly for a faster first screen. */
  priority?: boolean
  showMarketplaceDetails?: boolean
}

/** Storefront product tile. Uses plain img with srcset from the pre-generated sizes. */
export function ProductCard({
  product,
  slug,
  shopName,
  serviceArea,
  priority = false,
  showMarketplaceDetails = false,
}: ProductCardProps) {
  const cover = product.images[0]
  const image = cover ? responsiveImage(cover) : null

  return (
    <li>
      <Link
        href={`/s/${slug}/p/${product.id}`}
        className="group flex flex-col gap-3 rounded-3xl focus-visible:outline-offset-4"
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-shop-soft ring-1 ring-foreground/[0.06] transition-shadow duration-300 group-hover:shadow-card sm:rounded-3xl">
          {cover && image ? (
            <img
              src={image.sm}
              srcSet={image.srcSet}
              sizes="(min-width: 1024px) 26vw, 50vw"
              alt={`${product.name} from ${shopName}`}
              width={cover.width}
              height={cover.height}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : undefined}
              decoding="async"
              className={cn(
                'h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]',
                !product.inStock && 'opacity-60 saturate-[.75]',
              )}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-shop/50">
              <Package aria-hidden="true" size={30} />
              <span className="text-xs font-semibold text-muted-foreground">Ask for photos</span>
            </div>
          )}

          {!product.inStock ? (
            <Badge className="absolute left-3 top-3 h-6 px-2.5 font-semibold">Sold out</Badge>
          ) : null}

          {product.images.length > 1 ? (
            <Badge
              variant="outline"
              className="absolute bottom-3 left-3 h-6 border-transparent bg-card/90 px-2.5 font-semibold backdrop-blur-sm"
            >
              <Images data-icon="inline-start" aria-hidden="true" />
              {product.images.length}
              <span className="sr-only">photos</span>
            </Badge>
          ) : null}

          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 hidden size-9 translate-y-1 items-center justify-center rounded-full bg-shop text-shop-foreground opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:flex"
          >
            <ArrowUpRight size={16} />
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-1 px-0.5">
          <h3 className="break-words text-sm font-semibold leading-snug tracking-[-0.02em] sm:text-base">
            {product.name}
          </h3>
          <p
            className={cn(
              'text-sm font-semibold tabular-nums sm:text-[15px]',
              product.inStock ? 'text-foreground/75' : 'text-muted-foreground',
            )}
          >
            {formatNaira(product.priceNaira)}
          </p>
          {showMarketplaceDetails ? (
            <>
              <p className="truncate text-xs font-semibold text-muted-foreground">{shopName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[serviceArea, marketplaceCategoryLabel(product.category)].filter(Boolean).join(' · ')}
              </p>
            </>
          ) : null}
        </div>
      </Link>
    </li>
  )
}
