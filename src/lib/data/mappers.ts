import { getAccent } from '@/lib/palette'
import type { MarketplaceCategory } from '@/lib/marketplace'
import type { Product, ProductImage, Storefront } from '@/lib/types'

export const STOREFRONT_COLUMNS =
  'id, name, slug, bio, whatsapp_number, logo_path, accent, service_area, delivery_info, public_contact_email, created_at, updated_at'
export const STOREFRONT_OWNER_COLUMNS = STOREFRONT_COLUMNS

export const PRODUCT_COLUMNS =
  'id, storefront_id, name, description, category, price_naira, in_stock, is_visible, position, created_at, updated_at'

export const PRODUCT_IMAGE_COLUMNS = 'id, product_id, path_sm, path_md, path_lg, width, height, position'

export interface StorefrontRow {
  id: string
  name: string
  slug: string
  bio: string
  whatsapp_number: string
  logo_path: string | null
  accent: string
  service_area?: string
  delivery_info?: string
  public_contact_email?: string | null
  created_at: string
  updated_at: string
}

export interface ProductRow {
  id: string
  storefront_id: string
  name: string
  description: string
  category: MarketplaceCategory
  price_naira: number
  in_stock: boolean
  is_visible: boolean
  position: number
  created_at: string
  updated_at: string
}

export interface ProductImageRow {
  id: string
  product_id: string
  path_sm: string
  path_md: string
  path_lg: string
  width: number
  height: number
  position: number
}

export function mapStorefrontRow(row: StorefrontRow): Storefront {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    bio: row.bio ?? '',
    serviceArea: row.service_area ?? '',
    deliveryInfo: row.delivery_info ?? '',
    publicContactEmail: row.public_contact_email ?? null,
    whatsappNumber: row.whatsapp_number,
    logoPath: row.logo_path,
    accent: getAccent(row.accent).key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapProductRow(row: ProductRow, images: ProductImage[] = []): Product {
  return {
    id: row.id,
    storefrontId: row.storefront_id,
    name: row.name,
    description: row.description ?? '',
    category: row.category ?? 'other',
    priceNaira: row.price_naira,
    inStock: row.in_stock,
    isVisible: row.is_visible,
    position: row.position,
    createdAt: row.created_at,
    images,
  }
}

export function mapProductImageRow(row: ProductImageRow): ProductImage {
  return {
    id: row.id,
    pathSm: row.path_sm,
    pathMd: row.path_md,
    pathLg: row.path_lg,
    width: row.width,
    height: row.height,
    position: row.position,
  }
}

/** Group ordered image rows by product id, keeping their order. */
export function groupImagesByProduct(rows: ProductImageRow[]): Map<string, ProductImage[]> {
  const grouped = new Map<string, ProductImage[]>()
  for (const row of rows) {
    const list = grouped.get(row.product_id) ?? []
    list.push(mapProductImageRow(row))
    grouped.set(row.product_id, list)
  }
  return grouped
}
