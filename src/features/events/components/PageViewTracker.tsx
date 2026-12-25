'use client'

import { useEffect } from 'react'
import { recordEvent } from '@/features/events/client'

interface PageViewTrackerProps {
  slug: string
  productId?: string | null
}

/**
 * Records anonymous view events once per tab session.
 * A product page visit also counts as a shop view, so the dashboard total reflects
 * visitors who land directly on a product link as well as those who open the shop.
 */
export function PageViewTracker({ slug, productId = null }: PageViewTrackerProps) {
  useEffect(() => {
    if (productId) {
      recordEvent({ type: 'product_view', slug, productId, dedupeKey: `pv:${slug}:${productId}` })
    }
    recordEvent({ type: 'storefront_view', slug, productId: null, dedupeKey: `sv:${slug}` })
  }, [slug, productId])

  return null
}
