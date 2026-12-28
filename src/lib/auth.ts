import 'server-only'
import type { User } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { Storefront } from '@/lib/types'

/**
 * Returns the signed-in user, or null. Never throws for a missing/expired session.
 * Wrapped in React cache() so layout + page in one request share a single Auth call.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured()) return null
  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.getUser()
    if (error) return null
    return data.user ?? null
  } catch (error) {
    console.error('[auth] could not read session:', error instanceof Error ? error.message : 'unknown error')
    return null
  }
})

/** Server-component guard: sends visitors to log in and remembers where they were going. */
export async function requireUser(nextPath = '/dashboard'): Promise<User> {
  const user = await getCurrentUser()
  if (!user) {
    const kind = nextPath.startsWith('/messages') || nextPath.startsWith('/marketplace')
      ? '&kind=customer'
      : ''
    redirect(`/login?next=${encodeURIComponent(nextPath)}${kind}`)
  }
  return user
}

/** User plus their storefront (if they have created one yet). */
export async function getVendorSession(): Promise<{ user: User; storefront: Storefront | null } | null> {
  const user = await getCurrentUser()
  if (!user) return null
  const storefront = await getStorefrontForOwner(user.id)
  return { user, storefront }
}

/** Existing shops take precedence; vendor-intent accounts without a shop resume onboarding. */
export async function getAccountHomePath(user: User): Promise<string> {
  const storefront = await getStorefrontForOwner(user.id)
  if (storefront || user.user_metadata?.account_type === 'vendor') {
    return storefront ? '/dashboard' : '/onboarding'
  }
  return '/marketplace'
}
