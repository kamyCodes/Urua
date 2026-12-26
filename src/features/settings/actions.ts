'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export interface SettingsActionResult {
  ok: boolean
  message: string
}

const profileSchema = z.object({
  displayName: z.string().trim().max(60, 'Use 60 characters or fewer.'),
  preferredArea: z.string().trim().max(100, 'Use 100 characters or fewer.'),
  theme: z.enum(['light', 'dark', 'system']),
})

const passwordSchema = z.string().min(8, 'Use at least 8 characters.').max(72, 'Use 72 characters or fewer.')

async function removeAccountImages(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
): Promise<string | null> {
  const bucket = supabase.storage.from('storefronts')
  const directories = [userId]
  const paths: string[] = []

  while (directories.length > 0) {
    const directory = directories.pop()
    if (!directory) continue

    let offset = 0
    while (true) {
      const { data, error } = await bucket.list(directory, {
        limit: 100,
        offset,
        sortBy: { column: 'name', order: 'asc' },
      })
      if (error) return error.message

      for (const item of data) {
        const path = `${directory}/${item.name}`
        if (item.id === null) directories.push(path)
        else paths.push(path)
      }

      if (data.length < 100) break
      offset += data.length
    }
  }

  for (let index = 0; index < paths.length; index += 100) {
    const { error } = await bucket.remove(paths.slice(index, index + 100))
    if (error) return error.message
  }
  return null
}

export async function updateProfileAction(formData: FormData): Promise<SettingsActionResult> {
  const parsed = profileSchema.safeParse({
    displayName: formData.get('displayName'),
    preferredArea: formData.get('preferredArea'),
    theme: formData.get('theme'),
  })
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check your settings.' }
  if (!isSupabaseConfigured()) return { ok: false, message: 'Account settings are temporarily unavailable.' }

  const user = await getCurrentUser()
  if (!user) return { ok: false, message: 'Your session has ended. Log in again.' }
  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.updateUser({
    data: {
      ...user.user_metadata,
      display_name: parsed.data.displayName,
      preferred_area: parsed.data.preferredArea,
      theme: parsed.data.theme,
    },
  })
  if (error) {
    console.error('[settings] profile update failed:', error.message)
    return { ok: false, message: 'We could not save your profile. Try again.' }
  }

  const cookieStore = await cookies()
  cookieStore.set('urua-theme', parsed.data.theme, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  return { ok: true, message: 'Your settings are saved.' }
}

export async function updatePasswordAction(formData: FormData): Promise<SettingsActionResult> {
  const parsed = passwordSchema.safeParse(formData.get('password'))
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Enter a new password.' }
  if (formData.get('confirmPassword') !== parsed.data) {
    return { ok: false, message: 'The two passwords do not match.' }
  }
  if (!isSupabaseConfigured()) return { ok: false, message: 'Account settings are temporarily unavailable.' }

  const user = await getCurrentUser()
  if (!user) return { ok: false, message: 'Your session has ended. Log in again.' }
  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.auth.updateUser({ password: parsed.data })
  if (error) {
    console.error('[settings] password update failed:', error.message)
    return { ok: false, message: 'We could not change your password. Try again.' }
  }
  return { ok: true, message: 'Your password has been changed.' }
}

export async function updateVendorNotificationsAction(formData: FormData): Promise<SettingsActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, message: 'Your session has ended. Log in again.' }
  const storefront = await getStorefrontForOwner(user.id)
  if (!storefront && user.user_metadata?.account_type !== 'vendor') {
    return { ok: false, message: 'Only vendor accounts can change this setting.' }
  }
  const enabled = formData.get('chatEmailNotifications') === 'on'
  const supabase = await createSupabaseServerClient()
  const { error } = await supabase
    .from('vendor_preferences')
    .upsert({ owner_id: user.id, chat_email_notifications: enabled })
  if (error) {
    console.error('[settings] vendor notification preference update failed:', error.message)
    return { ok: false, message: 'We could not save your notification preference.' }
  }
  return { ok: true, message: enabled ? 'Chat email alerts are on.' : 'Chat email alerts are off.' }
}

export async function deleteAccountAction(formData: FormData): Promise<SettingsActionResult> {
  if (formData.get('confirmation') !== 'DELETE') {
    return { ok: false, message: 'Type DELETE exactly to confirm account removal.' }
  }
  if (!isSupabaseConfigured()) return { ok: false, message: 'Account removal is temporarily unavailable.' }

  const user = await getCurrentUser()
  if (!user) return { ok: false, message: 'Your session has ended. Log in again.' }
  const supabase = await createSupabaseServerClient()
  const storageError = await removeAccountImages(supabase, user.id)
  if (storageError) {
    console.error('[settings] account image removal failed:', storageError)
    return { ok: false, message: 'We could not remove your uploaded shop photos. Your account was not deleted.' }
  }
  const { error } = await supabase.rpc('delete_my_account')
  if (error) {
    console.error('[settings] account deletion failed:', error.message)
    return { ok: false, message: 'We could not delete your account. Try again or contact support.' }
  }
  const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
  if (signOutError) console.error('[settings] sign out after deletion failed:', signOutError.message)
  redirect('/')
}
