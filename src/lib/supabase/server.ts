import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { getSupabaseConfig } from './config'

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.')
    this.name = 'SupabaseNotConfiguredError'
  }
}

/**
 * Request-scoped client that carries the signed-in vendor's session.
 * Uses the anon key plus the user's cookies; RLS decides what the user can touch.
 */
export async function createSupabaseServerClient() {
  const { url, anonKey, configured } = getSupabaseConfig()
  if (!configured || !url || !anonKey) throw new SupabaseNotConfiguredError()

  const cookieStore = await cookies()

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components cannot write cookies. Middleware refreshes the session instead.
        }
      },
    },
  })
}

/**
 * Stateless keyless client for public reads and event capture.
 * No cookies are attached, so the result can be cached and shared across visitors.
 */
export function createSupabasePublicClient() {
  const { url, anonKey, configured } = getSupabaseConfig()
  if (!configured || !url || !anonKey) throw new SupabaseNotConfiguredError()

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
