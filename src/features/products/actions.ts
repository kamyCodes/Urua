'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import type { MoveDirection, SaveProductResult, SimpleActionResult } from '@/features/products/types'
import { storefrontTag } from '@/lib/data/storefronts'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { firstError } from '@/lib/utils'
import { productSaveSchema } from '@/lib/validation/product'

type VendorContext = {
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>
  userId: string
  shop: { id: string; slug: string }
}

/** Session + own storefront. Every product mutation starts here. */
async function loadVendorContext(): Promise<VendorContext | null> {
  const supabase = await createSupabaseServerClient()
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) return null

  const { data: shop, error: shopError } = await supabase
    .from('storefronts')
    .select('id, slug')
    .eq('owner_id', userData.user.id)
    .maybeSingle()

  if (shopError) {
    console.error('[products] storefront lookup failed:', shopError.message)
    return null
  }
  if (!shop) return null

  return { supabase, userId: userData.user.id, shop: shop as { id: string; slug: string } }
}

const AUTH_ERROR = 'Your session has ended. Log in again, then try once more.'
const GENERIC_ERROR = 'Something went wrong on our side. Try again in a moment.'

function refreshStorefront(slug: string) {
  revalidateTag(storefrontTag(slug))
  // "layout" covers the storefront home and every product detail page under it.
  revalidatePath(`/s/${slug}`, 'layout')
  revalidatePath(`/s/${slug}/opengraph-image`)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/products')
  revalidatePath('/dashboard/share')
  revalidatePath('/marketplace')
}

/**
 * Create or update a product and its ordered photos in one database transaction.
 * Photos are uploaded straight from the browser to the vendor's storage folder,
 * then this action verifies every path belongs to the vendor before saving.
 */
export async function saveProductAction(input: unknown): Promise<SaveProductResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'The database is not connected yet. Add your Supabase keys, then try again.' }
  }

  try {
    const context = await loadVendorContext()
    if (!context) return { ok: false, error: AUTH_ERROR }
    const { supabase, userId, shop } = context

    const parsed = productSaveSchema.safeParse(input)
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors
      return {
        ok: false,
        fieldErrors: {
          name: firstError(errors.name),
          category: firstError(errors.category),
          price: firstError(errors.price),
          description: firstError(errors.description),
          inStock: firstError(errors.inStock),
          images: firstError(errors.images),
        },
      }
    }
    const data = parsed.data

    // Defence in depth: the save_product function also checks the folder prefix.
    // Shape: <uid>/products/<uuid>/{sm|md|lg}.{webp|jpg}
    const safeUserId = userId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const ownedPath = new RegExp(`^${safeUserId}/products/[a-f0-9-]{36}/(sm|md|lg)\\.(webp|jpg)$`)
    const pathsAreOwned = data.images.every(
      (image) => ownedPath.test(image.pathSm) && ownedPath.test(image.pathMd) && ownedPath.test(image.pathLg),
    )
    if (!pathsAreOwned) {
      return {
        ok: false,
        fieldErrors: { images: 'One of the photos could not be saved. Remove it and upload it again.' },
      }
    }

    const productId = data.productId
    let oldPaths: string[] = []

    if (productId) {
      const { data: existing, error: existingError } = await supabase
        .from('products')
        .select('id')
        .eq('id', productId)
        .eq('storefront_id', shop.id)
        .maybeSingle()

      if (existingError) {
        console.error('[products] lookup before save failed:', existingError.message)
        return { ok: false, error: GENERIC_ERROR }
      }
      if (!existing) {
        return { ok: false, error: 'That product no longer exists. Go back to your products list.' }
      }

      const { data: oldImageRows, error: oldImagesError } = await supabase
        .from('product_images')
        .select('path_sm, path_md, path_lg')
        .eq('product_id', productId)

      if (oldImagesError) {
        console.error('[products] old image lookup failed:', oldImagesError.message)
        return { ok: false, error: GENERIC_ERROR }
      }

      oldPaths = (oldImageRows ?? []).flatMap((row) => [row.path_sm, row.path_md, row.path_lg])
    }

    const { data: savedId, error: saveError } = await supabase.rpc('save_product_with_category', {
      p_product_id: productId,
      p_storefront_id: productId ? null : shop.id,
      p_name: data.name,
      p_description: data.description,
      p_price_naira: data.price,
      p_in_stock: data.inStock,
      p_category: data.category,
      p_images: data.images,
    })

    if (saveError || !savedId) {
      console.error(
        '[products] save_product RPC failed:',
        saveError ? `${saveError.code ?? 'error'} ${saveError.message}` : 'no id returned',
      )
      return { ok: false, error: 'We could not save this product right now. Check the details and try again.' }
    }

    // After a successful update, remove photo files that are no longer referenced.
    if (oldPaths.length > 0) {
      const newPaths = new Set(data.images.flatMap((image) => [image.pathSm, image.pathMd, image.pathLg]))
      const removedPaths = Array.from(new Set(oldPaths.filter((path) => !newPaths.has(path))))
      if (removedPaths.length > 0) {
        const { error: removeError } = await supabase.storage.from('storefronts').remove(removedPaths)
        if (removeError) console.error('[products] removed photo cleanup failed:', removeError.message)
      }
    }

    refreshStorefront(shop.slug)
    return { ok: true, productId: savedId as string }
  } catch (error) {
    console.error('[products] save failed:', error instanceof Error ? error.message : 'unknown error')
    return { ok: false, error: GENERIC_ERROR }
  }
}

export async function setProductStockAction(productId: string, inStock: boolean): Promise<SimpleActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: GENERIC_ERROR }
  if (typeof productId !== 'string' || typeof inStock !== 'boolean') return { ok: false, error: GENERIC_ERROR }

  try {
    const context = await loadVendorContext()
    if (!context) return { ok: false, error: AUTH_ERROR }
    const { supabase, shop } = context

    const { data, error } = await supabase
      .from('products')
      .update({ in_stock: inStock })
      .eq('id', productId)
      .eq('storefront_id', shop.id)
      .select('id')
      .maybeSingle()

    if (error || !data) {
      if (error) console.error('[products] stock update failed:', error.message)
      return { ok: false, error: 'We could not update availability. Try again.' }
    }

    refreshStorefront(shop.slug)
    return { ok: true }
  } catch (error) {
    console.error('[products] stock update failed:', error instanceof Error ? error.message : 'unknown error')
    return { ok: false, error: GENERIC_ERROR }
  }
}

export async function setProductVisibilityAction(productId: string, isVisible: boolean): Promise<SimpleActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: GENERIC_ERROR }
  if (typeof productId !== 'string' || typeof isVisible !== 'boolean') return { ok: false, error: GENERIC_ERROR }

  try {
    const context = await loadVendorContext()
    if (!context) return { ok: false, error: AUTH_ERROR }
    const { supabase, shop } = context

    const { data, error } = await supabase
      .from('products')
      .update({ is_visible: isVisible })
      .eq('id', productId)
      .eq('storefront_id', shop.id)
      .select('id')
      .maybeSingle()

    if (error || !data) {
      if (error) console.error('[products] visibility update failed:', error.message)
      return { ok: false, error: 'We could not update visibility. Try again.' }
    }

    refreshStorefront(shop.slug)
    return { ok: true }
  } catch (error) {
    console.error('[products] visibility update failed:', error instanceof Error ? error.message : 'unknown error')
    return { ok: false, error: GENERIC_ERROR }
  }
}

/** Swap a product with its neighbour and re-number positions so order stays predictable. */
export async function moveProductAction(productId: string, direction: MoveDirection): Promise<SimpleActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: GENERIC_ERROR }
  if (typeof productId !== 'string' || (direction !== 'up' && direction !== 'down')) {
    return { ok: false, error: GENERIC_ERROR }
  }

  try {
    const context = await loadVendorContext()
    if (!context) return { ok: false, error: AUTH_ERROR }
    const { supabase, shop } = context

    const { data: rows, error: listError } = await supabase
      .from('products')
      .select('id')
      .eq('storefront_id', shop.id)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true })

    if (listError || !rows) {
      if (listError) console.error('[products] reorder list failed:', listError.message)
      return { ok: false, error: 'We could not reorder your products. Try again.' }
    }

    const ids = (rows as Array<{ id: string }>).map((row) => row.id)
    const index = ids.indexOf(productId)
    const target = direction === 'up' ? index - 1 : index + 1
    if (index === -1) return { ok: false, error: 'That product no longer exists.' }
    if (target < 0 || target >= ids.length) return { ok: true } // already at the edge

    const reordered = [...ids]
    const currentId = reordered[index]
    const targetId = reordered[target]
    if (!currentId || !targetId) return { ok: true }
    reordered[index] = targetId
    reordered[target] = currentId

    const updates = reordered.map((id, position) =>
      supabase.from('products').update({ position }).eq('id', id).eq('storefront_id', shop.id),
    )
    const results = await Promise.all(updates)
    const failed = results.find((result) => result.error)
    if (failed?.error) {
      console.error('[products] reorder update failed:', failed.error.message)
      return { ok: false, error: 'We could not reorder your products. Try again.' }
    }

    refreshStorefront(shop.slug)
    return { ok: true }
  } catch (error) {
    console.error('[products] reorder failed:', error instanceof Error ? error.message : 'unknown error')
    return { ok: false, error: GENERIC_ERROR }
  }
}

export async function deleteProductAction(productId: string): Promise<SimpleActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: GENERIC_ERROR }
  if (typeof productId !== 'string') return { ok: false, error: GENERIC_ERROR }

  try {
    const context = await loadVendorContext()
    if (!context) return { ok: false, error: AUTH_ERROR }
    const { supabase, shop } = context

    const { data: existing, error: existingError } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .eq('storefront_id', shop.id)
      .maybeSingle()

    if (existingError) {
      console.error('[products] lookup before delete failed:', existingError.message)
      return { ok: false, error: GENERIC_ERROR }
    }
    if (!existing) {
      refreshStorefront(shop.slug)
      return { ok: true }
    }

    const { data: imageRows, error: imageError } = await supabase
      .from('product_images')
      .select('path_sm, path_md, path_lg')
      .eq('product_id', productId)

    if (imageError) {
      console.error('[products] image lookup before delete failed:', imageError.message)
      return { ok: false, error: GENERIC_ERROR }
    }

    const { error: deleteError } = await supabase
      .from('products')
      .delete()
      .eq('id', productId)
      .eq('storefront_id', shop.id)

    if (deleteError) {
      console.error('[products] delete failed:', deleteError.message)
      return { ok: false, error: 'We could not delete that product. Try again.' }
    }

    // Image rows are removed by cascade. Remove the files after the database is consistent.
    const paths = Array.from(
      new Set((imageRows ?? []).flatMap((row) => [row.path_sm, row.path_md, row.path_lg])),
    )
    if (paths.length > 0) {
      const { error: removeError } = await supabase.storage.from('storefronts').remove(paths)
      if (removeError) console.error('[products] deleted photo cleanup failed:', removeError.message)
    }

    refreshStorefront(shop.slug)
    return { ok: true }
  } catch (error) {
    console.error('[products] delete failed:', error instanceof Error ? error.message : 'unknown error')
    return { ok: false, error: GENERIC_ERROR }
  }
}
