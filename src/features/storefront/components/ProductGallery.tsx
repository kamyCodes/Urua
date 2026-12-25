'use client'

import { ChevronLeft, ChevronRight, Package } from 'lucide-react'
import { useState } from 'react'
import { responsiveImage } from '@/lib/supabase/storage'
import type { ProductImage } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ProductGalleryProps {
  images: ProductImage[]
  productName: string
  shopName: string
  soldOut: boolean
}

/**
 * Main photo with thumbnails and previous/next buttons.
 * Buttons are 48px so they are easy to hit on a phone, and thumbnails expose
 * their selected state with aria-current.
 */
export function ProductGallery({ images, productName, shopName, soldOut }: ProductGalleryProps) {
  const [active, setActive] = useState(0)

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-[24px] bg-[var(--shop-accent-soft)] text-muted/50 sm:rounded-[32px]">
        <Package aria-hidden="true" size={34} />
      </div>
    )
  }

  const safeIndex = Math.min(active, images.length - 1)
  const image = images[safeIndex]
  const urls = image ? responsiveImage(image) : null

  function go(delta: -1 | 1) {
    setActive((current) => (current + delta + images.length) % images.length)
  }

  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-[var(--shop-accent-soft)] sm:rounded-[32px]">
        {image && urls ? (
          <img
            key={image.id}
            src={urls.md}
            srcSet={urls.srcSet}
            sizes="(min-width: 1024px) 560px, 100vw"
            width={image.width}
            height={image.height}
            alt={`${productName} — photo ${safeIndex + 1} of ${images.length} from ${shopName}`}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full animate-fade object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted/45">
            <Package aria-hidden="true" size={34} />
          </div>
        )}

        {soldOut ? (
          <>
            <div aria-hidden="true" className="absolute inset-0 bg-cream/20" />
            <span className="pill absolute left-4 top-4 bg-ink text-cream">Sold out</span>
          </>
        ) : null}

        {images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream/90 text-ink shadow-sm backdrop-blur transition-colors hover:bg-cream"
            >
              <ChevronLeft aria-hidden="true" size={20} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream/90 text-ink shadow-sm backdrop-blur transition-colors hover:bg-cream"
            >
              <ChevronRight aria-hidden="true" size={20} />
            </button>
            <span className="pill absolute bottom-3 right-3 bg-cream/90 tabular-nums text-ink backdrop-blur-sm">
              {safeIndex + 1}/{images.length}
            </span>
          </>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div
          className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1"
          role="group"
          aria-label="Product photos"
        >
          {images.map((item, index) => {
            const thumb = responsiveImage(item)
            const selected = index === safeIndex
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show photo ${index + 1}`}
                aria-current={selected ? 'true' : undefined}
                className={cn(
                  'relative h-20 w-16 shrink-0 overflow-hidden rounded-[14px] border-2 bg-[var(--shop-accent-soft)] transition-all sm:h-24 sm:w-20',
                  selected
                    ? 'border-[var(--shop-accent)]'
                    : 'border-transparent opacity-65 hover:opacity-100',
                )}
              >
                {thumb ? (
                  <img
                    src={thumb.sm}
                    srcSet={thumb.srcSet}
                    sizes="80px"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
