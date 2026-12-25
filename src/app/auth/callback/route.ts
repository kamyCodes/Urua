import { NextResponse, type NextRequest } from 'next/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { safeNextPath } from '@/lib/utils'

type OtpType = 'signup' | 'email' | 'magiclink' | 'recovery' | 'invite' | 'email_change'
const OTP_TYPES = new Set<string>(['signup', 'email', 'magiclink', 'recovery', 'invite', 'email_change'])

/**
 * Finishes email confirmation links.
 * Supports both the PKCE `code` flow and custom email templates that pass `token_hash`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const next = safeNextPath(searchParams.get('next'), '/dashboard')

  const failure = (message: string) =>
    NextResponse.redirect(new URL(`/login?message=${message}&next=${encodeURIComponent(next)}`, origin))

  if (!isSupabaseConfigured()) return failure('link-expired')

  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')

  try {
    const supabase = await createSupabaseServerClient()

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) return failure('link-expired')
    } else if (tokenHash && type && OTP_TYPES.has(type)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: type as OtpType,
      })
      if (error) return failure('link-expired')
    } else {
      return failure('link-expired')
    }
  } catch (error) {
    console.error('[auth] callback failed:', error instanceof Error ? error.message : 'unknown error')
    return failure('link-expired')
  }

  return NextResponse.redirect(new URL(next, origin))
}
