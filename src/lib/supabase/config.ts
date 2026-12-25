export interface SupabaseConfig {
  url: string | null
  anonKey: string | null
  configured: boolean
}

export function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || null
  const configured = Boolean(url && anonKey && /^https?:\/\//.test(url) && !url.includes('your-project-ref'))
  return { url: configured ? url : null, anonKey: configured ? anonKey : null, configured }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured
}
