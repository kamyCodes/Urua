import 'server-only'
import {
  PRODUCT_COLUMNS,
  PRODUCT_IMAGE_COLUMNS,
  groupImagesByProduct,
  mapProductRow,
  type ProductImageRow,
  type ProductRow,
} from '@/lib/data/mappers'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { Product } from '@/lib/types'

/**
 * All products for the vendor's own storefront, in display order.
 * RLS lets a vendor read their hidden products; the storefront_id filter keeps
 * another vendor's public products out of this dashboard query.
 */
export async function listVendorProducts(storefrontId: string): Promise<Product[]> {
  const supabase = await createSupabaseServerClient()

  const { data: productData, error: productError } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('storefront_id', storefrontId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })

  if (productError) {
    console.error('[data:products] list failed:', productError.message)
    throw new Error('Could not load your products.')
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
      console.error('[data:products] image list failed:', imageError.message)
      throw new Error('Could not load product photos.')
    }
    imageRows = (imageData ?? []) as ProductImageRow[]
  }

  const imagesByProduct = groupImagesByProduct(imageRows)
  return productRows.map((row) => mapProductRow(row, imagesByProduct.get(row.id) ?? []))
}

/** One product for the edit form. Scoped by storefront so one vendor cannot open another's editor. */
export async function getVendorProduct(storefrontId: string, productId: string): Promise<Product | null> {
  const supabase = await createSupabaseServerClient()

  const { data: productData, error: productError } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('id', productId)
    .eq('storefront_id', storefrontId)
    .maybeSingle()

  if (productError) {
    console.error('[data:products] get failed:', productError.message)
    throw new Error('Could not load this product.')
  }
  if (!productData) return null

  const { data: imageData, error: imageError } = await supabase
    .from('product_images')
    .select(PRODUCT_IMAGE_COLUMNS)
    .eq('product_id', productId)
    .order('position', { ascending: true })

  if (imageError) {
    console.error('[data:products] image get failed:', imageError.message)
    throw new Error('Could not load product photos.')
  }

  return mapProductRow(productData as ProductRow, groupImagesByProduct((imageData ?? []) as ProductImageRow[]).get(productId) ?? [])
}
