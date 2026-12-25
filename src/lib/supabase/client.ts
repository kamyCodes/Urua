'use client'

import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseConfig } from './config'

type BrowserSupabase = ReturnType<typeof createBrowserClient>

let cachedClient: BrowserSupabase | null = null

/**
 * Browser client used only for direct image uploads and sign-out.
 * The session lives in cookies so server actions and the browser see the same user.
 */
export function createSupabaseBrowserClient(): BrowserSupabase {
  if (cachedClient) return cachedClient

  const { url, anonKey, configured } = getSupabaseConfig()
  if (!configured || !url || !anonKey) {
    throw new Error('Supabase is not configured.')
  }

  cachedClient = createBrowserClient(url, anonKey)
  return cachedClient
}
