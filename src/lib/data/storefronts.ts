import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import {
  PRODUCT_COLUMNS,
  PRODUCT_IMAGE_COLUMNS,
  STOREFRONT_COLUMNS,
  STOREFRONT_OWNER_COLUMNS,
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

export interface PublicSitemapEntry {
  slug: string
  updatedAt: string
  productIds: string[]
}

/** Public storefront and product URLs for the sitemap. */
export async function getPublicSitemapEntries(): Promise<PublicSitemapEntry[]> {
  if (!isSupabaseConfigured()) return []

  const supabase = createSupabasePublicClient()
  const { data: storefrontRows, error: storefrontError } = await supabase
    .from('storefronts')
    .select('slug, updated_at')

  if (storefrontError) {
    console.error('[data:sitemap] storefront lookup failed:', storefrontError.message)
    return []
  }

  const slugs = (storefrontRows ?? []).map((row) => row.slug as string)
  if (slugs.length === 0) return []

  const { data: shopRows, error: shopError } = await supabase
    .from('storefronts')
    .select('id, slug, updated_at')
    .in('slug', slugs)

  if (shopError) {
    console.error('[data:sitemap] shop lookup failed:', shopError.message)
    return []
  }

  const shopIds = (shopRows ?? []).map((row) => row.id as string)
  if (shopIds.length === 0) return []

  const { data: productRows, error: productError } = await supabase
    .from('products')
    .select('id, storefront_id, updated_at')
    .in('storefront_id', shopIds)
    .eq('is_visible', true)

  if (productError) {
    console.error('[data:sitemap] product lookup failed:', productError.message)
  }

  const shopById = new Map((shopRows ?? []).map((row) => [row.id as string, row]))
  return (shopRows ?? []).map((shop) => {
    const latest = (productRows ?? [])
      .filter((product) => product.storefront_id === shop.id)
      .reduce(
        (max, product) =>
          new Date(product.updated_at).getTime() > max
            ? new Date(product.updated_at).getTime()
            : max,
        new Date(shop.updated_at).getTime(),
      )
    return {
      slug: shop.slug as string,
      updatedAt: new Date(latest).toISOString(),
      productIds: (productRows ?? [])
        .filter((product) => product.storefront_id === shop.id)
        .map((product) => product.id as string),
    }
  })
}

/** The signed-in vendor's own storefront. Cached per request so layout and page share one query. */
export const getStorefrontForOwner = cache(async (ownerId: string): Promise<Storefront | null> => {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('storefronts')
    .select(STOREFRONT_OWNER_COLUMNS)
    .eq('owner_id', ownerId)
    .maybeSingle()

  if (error) {
    console.error('[data:storefront] owner lookup failed:', error.message)
    throw new Error('Could not load your storefront.')
  }
  return data ? mapStorefrontRow(data as StorefrontRow) : null
})
