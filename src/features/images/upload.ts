'use client'

import type { ProcessedImage, ProcessedLogo } from '@/features/images/compress'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { STORAGE_BUCKET } from '@/lib/supabase/storage'
import type { ProductImageInput } from '@/lib/validation/product'

async function putObject(path: string, blob: Blob): Promise<void> {
  const supabase = createSupabaseBrowserClient()
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, blob, {
    contentType: blob.type || 'application/octet-stream',
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw new Error(error.message)
}

/** Remove files that belong to the signed-in vendor. Failures are ignored on purpose. */
export async function removeStoragePaths(paths: string[]): Promise<void> {
  const unique = Array.from(new Set(paths.filter(Boolean)))
  if (unique.length === 0) return
  try {
    const supabase = createSupabaseBrowserClient()
    await supabase.storage.from(STORAGE_BUCKET).remove(unique)
  } catch (error) {
    console.error('[storage] cleanup failed:', error instanceof Error ? error.message : 'unknown error')
  }
}

/**
 * Upload one prepared product photo as up to three objects under the vendor's folder.
 * Storage RLS requires the first path segment to equal the signed-in user's id.
 */
export async function uploadProductImage(userId: string, image: ProcessedImage): Promise<ProductImageInput> {
  const base = `${userId}/products/${crypto.randomUUID()}`
  const smPath = `${base}/sm.${image.ext}`
  const mdPath = `${base}/md.${image.ext}`
  const lgPath = `${base}/lg.${image.ext}`
  const uploaded: string[] = []

  try {
    await putObject(smPath, image.sm.blob)
    uploaded.push(smPath)

    let resolvedMd = smPath
    if (image.md.blob !== image.sm.blob) {
      await putObject(mdPath, image.md.blob)
      uploaded.push(mdPath)
      resolvedMd = mdPath
    }

    let resolvedLg = resolvedMd
    if (image.lg.blob !== image.md.blob) {
      await putObject(lgPath, image.lg.blob)
      uploaded.push(lgPath)
      resolvedLg = lgPath
    }

    return {
      pathSm: smPath,
      pathMd: resolvedMd,
      pathLg: resolvedLg,
      width: image.width,
      height: image.height,
    }
  } catch (error) {
    await removeStoragePaths(uploaded)
    throw error
  }
}

export async function uploadLogo(userId: string, logo: ProcessedLogo): Promise<string> {
  const path = `${userId}/logo/${crypto.randomUUID()}.${logo.ext}`
  await putObject(path, logo.blob)
  return path
}
