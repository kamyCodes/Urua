import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseConfig } from '@/lib/supabase/config'

function redirectWithCookies(target: URL, source: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(target)
  source.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}

/**
 * Refreshes Supabase auth cookies on account routes and applies the signed-in user's theme preference.
 * Public storefronts never touch auth in middleware, which keeps them cacheable and fast.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const { url, anonKey, configured } = getSupabaseConfig()

  const isVendorArea = pathname.startsWith('/dashboard') || pathname.startsWith('/onboarding')
  const isCustomerMessages = pathname === '/messages' || pathname.startsWith('/messages/')
  const isGuestBuilder = pathname === '/get-started' || pathname === '/draft-store'

  if (!configured || !url || !anonKey) {
    if (isVendorArea) {
      const target = request.nextUrl.clone()
      target.pathname = '/login'
      target.search = ''
      target.searchParams.set('setup', '1')
      return NextResponse.redirect(target)
    }
    if (isCustomerMessages) {
      const target = request.nextUrl.clone()
      target.pathname = '/login'
      target.search = ''
      target.searchParams.set('next', `${pathname}${search}`)
      return NextResponse.redirect(target)
    }
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  let user = null
  try {
    const result = await supabase.auth.getUser()
    if (result.error) {
      console.error('[middleware] auth lookup failed:', result.error.message)
    }
    user = result.data.user
  } catch (error) {
    // Network failure: let each route's server-side guard decide how to proceed.
    console.error('[middleware] could not refresh auth session:', error instanceof Error ? error.message : 'unknown error')
    return response
  }

  const savedTheme = user?.user_metadata?.theme
  if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
    response.cookies.set('urua-theme', savedTheme, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
  }

  const isAuthPage = pathname === '/login' || pathname === '/signup'

  if (user && isGuestBuilder) {
    const { data: shop, error: shopError } = await supabase
      .from('storefronts')
      .select('id')
      .eq('owner_id', user.id)
      .maybeSingle()
    if (shopError) {
      console.error('[middleware] account destination lookup failed:', shopError.message)
      return response
    }
    const target = request.nextUrl.clone()
    target.pathname = shop
      ? '/dashboard'
      : pathname === '/draft-store'
        ? user.user_metadata?.account_type === 'customer'
          ? '/marketplace'
          : '/onboarding'
        : user.user_metadata?.account_type === 'vendor'
          ? '/onboarding'
          : '/marketplace'
    target.search = ''
    if (pathname === '/draft-store' && target.pathname === '/onboarding') {
      target.searchParams.set('resume', '1')
    }
    return redirectWithCookies(target, response)
  }

  if (!user && (isVendorArea || isCustomerMessages)) {
    const target = request.nextUrl.clone()
    target.pathname = '/login'
    target.search = ''
    if (isCustomerMessages) target.searchParams.set('kind', 'customer')
    target.searchParams.set('next', `${pathname}${search}`)
    return redirectWithCookies(target, response)
  }

  if (user && (isAuthPage || pathname === '/')) {
    const { data: shop, error: shopError } = await supabase
      .from('storefronts')
      .select('id')
      .eq('owner_id', user.id)
      .maybeSingle()
    if (shopError) {
      console.error('[middleware] account destination lookup failed:', shopError.message)
      return response
    }
    const destination = shop
      ? '/dashboard'
      : user.user_metadata?.account_type === 'vendor'
        ? '/onboarding'
        : '/marketplace'
    const target = request.nextUrl.clone()
    target.pathname = destination
    target.search = ''
    return redirectWithCookies(target, response)
  }

  return response
}

export const config = {
  matcher: ['/', '/dashboard/:path*', '/onboarding', '/get-started', '/draft-store', '/messages/:path*', '/marketplace', '/settings', '/login', '/signup'],
}
