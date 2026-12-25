import { ArrowUpRight, Package } from 'lucide-react'
import Link from 'next/link'
import { formatNaira } from '@/lib/format'
import { responsiveImage } from '@/lib/supabase/storage'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ProductCardProps {
  product: Product
  slug: string
  shopName: string
  /** First row of the grid loads eagerly for a faster first screen. */
  priority?: boolean
}

/** Storefront product tile. Uses plain img with srcset from the pre-generated sizes. */
export function ProductCard({ product, slug, shopName, priority = false }: ProductCardProps) {
  const cover = product.images[0]
  const image = cover ? responsiveImage(cover) : null

  return (
    <li>
      <Link
        href={`/s/${slug}/p/${product.id}`}
        className="group block rounded-[24px] focus-visible:outline-offset-4"
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-[var(--shop-accent-soft)] sm:rounded-[24px]">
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
            <div className="flex h-full items-center justify-center text-muted/45">
              <Package aria-hidden="true" size={28} />
            </div>
          )}

          {!product.inStock ? (
            <span className="pill absolute left-3 top-3 bg-ink text-cream">Sold out</span>
          ) : null}

          {product.inStock && product.images.length > 1 ? (
            <span className="pill absolute bottom-3 right-3 bg-cream/90 text-[11px] text-ink backdrop-blur-sm">
              {product.images.length} photos
            </span>
          ) : null}
        </div>

        <div className="mt-3 flex items-start justify-between gap-3 px-0.5">
          <div className="min-w-0">
            <h3 className="break-words text-sm font-semibold leading-snug tracking-[-0.02em] sm:text-base">
              {product.name}
            </h3>
            <p className="mt-1 text-sm font-semibold tabular-nums text-ink/75 sm:text-[15px]">
              {formatNaira(product.priceNaira)}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="mt-0.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/10 bg-cream text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:flex"
          >
            <ArrowUpRight size={15} />
          </span>
        </div>
      </Link>
    </li>
  )
}
