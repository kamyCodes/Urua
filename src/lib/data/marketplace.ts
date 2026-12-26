import 'server-only'
import { getAccent } from '@/lib/palette'
import {
  PRODUCT_IMAGE_COLUMNS,
  groupImagesByProduct,
  mapProductRow,
  type ProductImageRow,
} from '@/lib/data/mappers'
import type { MarketplaceCategory } from '@/lib/marketplace'
import { createSupabasePublicClient } from '@/lib/supabase/server'
import type { Product } from '@/lib/types'

export const MARKETPLACE_PAGE_SIZE = 24

export type ProductMarketplaceSort = 'newest' | 'name' | 'price-asc' | 'price-desc'
export type ShopMarketplaceSort = 'newest' | 'name' | 'products'

export interface MarketplaceFilters {
  search: string
  category: MarketplaceCategory | null
  location: string
  allAreas?: boolean
  sort: ProductMarketplaceSort | ShopMarketplaceSort
  page: number
}

export interface MarketplaceProduct {
  product: Product
  shop: {
    slug: string
    name: string
    serviceArea: string
  }
}

export interface MarketplaceShop {
  id: string
  slug: string
  name: string
  bio: string
  serviceArea: string
  logoPath: string | null
  accent: ReturnType<typeof getAccent>['key']
  productCount: number
  inStockCount: number
}

interface MarketplaceProductRow {
  product_id: string
  storefront_id: string
  product_name: string
  description: string
  price_naira: number
  in_stock: boolean
  category: MarketplaceCategory
  product_position: number
  product_created_at: string
  product_updated_at: string
  shop_slug: string
  shop_name: string
  shop_service_area: string
}

interface MarketplaceShopRow {
  shop_id: string
  slug: string
  name: string
  bio: string
  service_area: string
  logo_path: string | null
  accent: string
  product_count: number
  in_stock_count: number
}

function getOffset(page: number): number {
  return (Math.max(1, page) - 1) * MARKETPLACE_PAGE_SIZE
}

export async function searchMarketplaceProducts(filters: MarketplaceFilters): Promise<{
  items: MarketplaceProduct[]
  hasMore: boolean
}> {
  const supabase = createSupabasePublicClient()
  const { data, error } = await supabase.rpc('search_marketplace_products', {
    p_search: filters.search || null,
    p_category: filters.category,
    p_location: filters.location || null,
    p_sort: filters.sort,
    p_limit: MARKETPLACE_PAGE_SIZE + 1,
    p_offset: getOffset(filters.page),
  })

  if (error) {
    console.error('[data:marketplace] product search failed:', error.message)
    throw new Error('Could not load marketplace products.')
  }

  const rows = (data ?? []) as MarketplaceProductRow[]
  const hasMore = rows.length > MARKETPLACE_PAGE_SIZE
  const pageRows = rows.slice(0, MARKETPLACE_PAGE_SIZE)
  const productIds = pageRows.map((row) => row.product_id)
  let imageRows: ProductImageRow[] = []

  if (productIds.length > 0) {
    const { data: images, error: imageError } = await supabase
      .from('product_images')
      .select(PRODUCT_IMAGE_COLUMNS)
      .in('product_id', productIds)
      .order('position', { ascending: true })

    if (imageError) {
      console.error('[data:marketplace] product image lookup failed:', imageError.message)
      throw new Error('Could not load marketplace product photos.')
    }
    imageRows = (images ?? []) as ProductImageRow[]
  }

  const imagesByProduct = groupImagesByProduct(imageRows)
  const items = pageRows.map((row) => ({
    product: mapProductRow(
      {
        id: row.product_id,
        storefront_id: row.storefront_id,
        name: row.product_name,
        description: row.description,
        price_naira: row.price_naira,
        in_stock: row.in_stock,
        category: row.category,
        is_visible: true,
        position: row.product_position,
        created_at: row.product_created_at,
        updated_at: row.product_updated_at,
      },
      imagesByProduct.get(row.product_id) ?? [],
    ),
    shop: {
      slug: row.shop_slug,
      name: row.shop_name,
      serviceArea: row.shop_service_area,
    },
  }))

  return { items, hasMore }
}

export async function searchMarketplaceShops(filters: MarketplaceFilters): Promise<{
  items: MarketplaceShop[]
  hasMore: boolean
}> {
  const supabase = createSupabasePublicClient()
  const { data, error } = await supabase.rpc('search_marketplace_shops', {
    p_search: filters.search || null,
    p_category: filters.category,
    p_location: filters.location || null,
    p_sort: filters.sort,
    p_limit: MARKETPLACE_PAGE_SIZE + 1,
    p_offset: getOffset(filters.page),
  })

  if (error) {
    console.error('[data:marketplace] shop search failed:', error.message)
    throw new Error('Could not load marketplace shops.')
  }

  const rows = (data ?? []) as MarketplaceShopRow[]
  return {
    hasMore: rows.length > MARKETPLACE_PAGE_SIZE,
    items: rows.slice(0, MARKETPLACE_PAGE_SIZE).map((row) => ({
      id: row.shop_id,
      slug: row.slug,
      name: row.name,
      bio: row.bio,
      serviceArea: row.service_area,
      logoPath: row.logo_path,
      accent: getAccent(row.accent).key,
      productCount: row.product_count,
      inStockCount: row.in_stock_count,
    })),
  }
}
