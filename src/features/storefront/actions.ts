'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import type { CheckSlugResult, SaveStorefrontResult } from '@/features/storefront/types'
import { storefrontTag } from '@/lib/data/storefronts'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { firstError } from '@/lib/utils'
import { checkSlugSchema, storefrontSaveSchema } from '@/lib/validation/storefront'

function refreshPublicStorefront(slug: string) {
  revalidateTag(storefrontTag(slug))
  revalidatePath(`/s/${slug}`)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/share')
  revalidatePath('/dashboard/storefront')
  revalidatePath('/dashboard/products')
}

/** Live slug check used while typing. The unique index is still the final guard. */
export async function checkSlugAction(rawSlug: string): Promise<CheckSlugResult> {
  if (!isSupabaseConfigured()) {
    return { available: false, message: 'The database is not connected yet.' }
  }

  try {
    const supabase = await createSupabaseServerClient()
    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) {
      return { available: false, message: 'Please log in again.' }
    }

    const parsed = checkSlugSchema.safeParse({ slug: rawSlug })
    if (!parsed.success) {
      return { available: false, message: firstError(parsed.error.flatten().fieldErrors.slug) ?? 'That link is not valid.' }
    }

    const { data, error } = await supabase
      .from('storefronts')
      .select('id, owner_id')
      .eq('slug', parsed.data.slug)
      .maybeSingle()

    if (error) {
      console.error('[storefront] slug check failed:', error.message)
      return { available: false, message: 'We could not check that link. Try again.' }
    }
    if (data && data.owner_id !== userData.user.id) {
      return { available: false, message: 'That link is already taken. Try another one.' }
    }
    return { available: true }
  } catch (error) {
    console.error('[storefront] slug check failed:', error instanceof Error ? error.message : 'unknown error')
    return { available: false, message: 'We could not check that link. Try again.' }
  }
}

/**
 * Create or update the signed-in vendor's single storefront.
 * owner_id is always taken from the session, never from the form payload.
 */
export async function saveStorefrontAction(input: unknown): Promise<SaveStorefrontResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'The database is not connected yet. Add your Supabase keys, then try again.' }
  }

  try {
    const supabase = await createSupabaseServerClient()
    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) {
      return { ok: false, error: 'Your session has ended. Log in again, then save your shop.' }
    }
    const user = userData.user

    const parsed = storefrontSaveSchema.safeParse(input)
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors
      return {
        ok: false,
        fieldErrors: {
          name: firstError(errors.name),
          slug: firstError(errors.slug),
          bio: firstError(errors.bio),
          serviceArea: firstError(errors.serviceArea),
          deliveryInfo: firstError(errors.deliveryInfo),
          publicContactEmail: firstError(errors.publicContactEmail),
          whatsapp: firstError(errors.whatsapp),
          accent: firstError(errors.accent),
          logo: firstError(errors.logoPath),
        },
      }
    }

    const data = parsed.data

    // Logos must be in this vendor's own folder and follow the uploader's naming scheme.
    let logoPath: string | null = data.logoPath ?? null
    if (logoPath) {
      const logoPattern = new RegExp(`^${user.id}/logo/[a-f0-9-]{36}\\.(webp|jpg)$`)
      if (!logoPattern.test(logoPath)) {
        return { ok: false, fieldErrors: { logo: 'That logo could not be saved. Upload it again.' } }
      }
    }

    const { data: existing, error: existingError } = await supabase
      .from('storefronts')
      .select('id, slug, logo_path')
      .eq('owner_id', user.id)
      .maybeSingle()

    if (existingError) {
      console.error('[storefront] lookup before save failed:', existingError.message)
      return { ok: false, error: 'We could not save your shop right now. Try again in a moment.' }
    }

    const payload = {
      name: data.name,
      slug: data.slug,
      bio: data.bio,
      service_area: data.serviceArea,
      delivery_info: data.deliveryInfo,
      public_contact_email: data.publicContactEmail || null,
      whatsapp_number: data.whatsapp,
      accent: data.accent,
      logo_path: logoPath,
    }

    if (existing) {
      const { data: updated, error: updateError } = await supabase
        .from('storefronts')
        .update(payload)
        .eq('id', existing.id)
        .eq('owner_id', user.id)
        .select('id, slug')
        .single()

      if (updateError || !updated) {
        if (updateError?.code === '23505') {
          return { ok: false, fieldErrors: { slug: 'That link is already taken. Try another one.' } }
        }
        console.error('[storefront] update failed:', updateError?.message ?? 'no row returned')
        return { ok: false, error: 'We could not save your shop right now. Try again in a moment.' }
      }

      // Clean up a replaced logo after the row is safely updated.
      if (existing.logo_path && existing.logo_path !== logoPath) {
        const { error: removeError } = await supabase.storage.from('storefronts').remove([existing.logo_path])
        if (removeError) console.error('[storefront] old logo cleanup failed:', removeError.message)
      }

      refreshPublicStorefront(existing.slug)
      if (existing.slug !== updated.slug) refreshPublicStorefront(updated.slug)

      return { ok: true, slug: updated.slug }
    }

    const { data: created, error: insertError } = await supabase
      .from('storefronts')
      .insert({ ...payload, owner_id: user.id })
      .select('id, slug')
      .single()

    if (insertError || !created) {
      if (insertError?.code === '23505') {
        return { ok: false, fieldErrors: { slug: 'That link is already taken. Try another one.' } }
      }
      console.error('[storefront] create failed:', insertError?.message ?? 'no row returned')
      return { ok: false, error: 'We could not create your shop right now. Try again in a moment.' }
    }

    refreshPublicStorefront(created.slug)
    revalidatePath('/onboarding')
    return { ok: true, slug: created.slug }
  } catch (error) {
    console.error('[storefront] save failed:', error instanceof Error ? error.message : 'unknown error')
    return { ok: false, error: 'We could not save your shop right now. Try again in a moment.' }
  }
}
