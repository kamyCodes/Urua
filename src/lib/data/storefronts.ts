import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import {
  PRODUCT_COLUMNS,
  PRODUCT_IMAGE_COLUMNS,
  STOREFRONT_COLUMNS,
  groupImagesByProduct,
  mapProductRow,
  mapStorefrontRow,
  type ProductImageRow,
  type ProductRow,
  type StorefrontRow,
} from '@/lib/data/mappers'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabasePublicClient, createSupabaseServerClient } from '@/lib/supabase/server'
import type { PublicStorefront, Storefront } from '@/lib/types'

/**
 * Cache tag for one storefront. Server actions call revalidateTag on this after
 * any change so public pages and the generated link preview never serve stale data.
 */
export function storefrontTag(slug: string): string {
  return `storefront:${slug}`
}

async function fetchPublicStorefront(slug: string): Promise<PublicStorefront | null> {
  const supabase = createSupabasePublicClient()

  const { data: shopData, error: shopError } = await supabase
    .from('storefronts')
    .select(STOREFRONT_COLUMNS)
    .eq('slug', slug)
    .maybeSingle()

  if (shopError) {
    console.error('[data:storefront] shop lookup failed:', shopError.message)
    throw new Error('Could not load this storefront.')
  }
  if (!shopData) return null

  const shop = mapStorefrontRow(shopData as StorefrontRow)

  const { data: productData, error: productError } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('storefront_id', shop.id)
    .eq('is_visible', true)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })

  if (productError) {
    console.error('[data:storefront] product lookup failed:', productError.message)
    throw new Error('Could not load products for this storefront.')
  }

  const productRows = (productData ?? []) as ProductRow[]
  const productIds = productRows.map((row) => row.id)

  let imageRows: ProductImageRow[] = []
  if (productIds.length > 0) {
    const { data: imageData, error: imageError } = await supabase
      .from('product_images')
      .select(PRODUCT_IMAGE_COLUMNS)
      .in('product_id', productIds)
      .order('position', { ascending: true })

    if (imageError) {
      console.error('[data:storefront] image lookup failed:', imageError.message)
      throw new Error('Could not load product photos.')
    }
    imageRows = (imageData ?? []) as ProductImageRow[]
  }

  const imagesByProduct = groupImagesByProduct(imageRows)
  const products = productRows.map((row) => mapProductRow(row, imagesByProduct.get(row.id) ?? []))

  // The generated preview image and its cache key must change when photos or prices do.
  const latestProductUpdate = productRows.reduce((latest, row) => {
    const timestamp = Date.parse(row.updated_at)
    return Number.isFinite(timestamp) && timestamp > latest ? timestamp : latest
  }, 0)
  const contentUpdatedAt = new Date(
    Math.max(Date.parse(shop.updatedAt) || 0, latestProductUpdate),
  ).toISOString()

  return { ...shop, contentUpdatedAt, products }
}

/**
 * Public storefront read with on-demand revalidation.
 * The anon client carries no cookies, so the result is shared by every visitor.
 */
export async function getPublicStorefrontBySlug(slug: string): Promise<PublicStorefront | null> {
  if (!isSupabaseConfigured()) return null
  if (!/^[a-z0-9-]{3,32}$/.test(slug)) return null

  return unstable_cache(() => fetchPublicStorefront(slug), ['public-storefront', slug], {
    revalidate: 300,
    tags: [storefrontTag(slug)],
  })()
}

/** The signed-in vendor's own storefront. Cached per request so layout and page share one query. */
export const getStorefrontForOwner = cache(async (ownerId: string): Promise<Storefront | null> => {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('storefronts')
    .select(STOREFRONT_COLUMNS)
    .eq('owner_id', ownerId)
    .maybeSingle()

  if (error) {
    console.error('[data:storefront] owner lookup failed:', error.message)
    throw new Error('Could not load your storefront.')
  }
  return data ? mapStorefrontRow(data as StorefrontRow) : null
})
