import { NextResponse, type NextRequest } from 'next/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { getAccountHomePath } from '@/lib/auth'
import { allowlistedNextPath } from '@/lib/redirects'

type OtpType = 'signup' | 'email' | 'magiclink' | 'recovery' | 'invite' | 'email_change'
const OTP_TYPES = new Set<string>(['signup', 'email', 'magiclink', 'recovery', 'invite', 'email_change'])

/**
 * Finishes email confirmation links.
 * Supports both the PKCE `code` flow and custom email templates that pass `token_hash`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  let next = allowlistedNextPath(searchParams.get('next'), '/marketplace')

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

  const supabase = await createSupabaseServerClient()
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError) {
    console.error('[auth] callback session lookup failed:', userError.message)
    return failure('link-expired')
  }
  if (userData.user) {
    const accountHome = await getAccountHomePath(userData.user)
    const signupNext = userData.user.user_metadata?.signup_next
    if (type === 'signup' && typeof signupNext === 'string' && (next === '/onboarding' || !searchParams.has('next'))) {
      try {
        next = allowlistedNextPath(decodeURIComponent(signupNext), accountHome)
      } catch {
        next = accountHome
      }
    } else if (!searchParams.has('next') || (userData.user.user_metadata?.account_type !== 'vendor' && next === '/onboarding')) {
      next = accountHome
    }
  }
  return NextResponse.redirect(new URL(next, origin))
}
