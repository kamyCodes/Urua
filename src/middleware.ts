import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseConfig } from '@/lib/supabase/config'
import { safeNextPath } from '@/lib/utils'

function redirectWithCookies(target: URL, source: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(target)
  source.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}

/**
 * Refreshes Supabase auth cookies only on vendor and auth routes.
 * Public storefronts never touch auth in middleware, which keeps them cacheable and fast.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const { url, anonKey, configured } = getSupabaseConfig()

  const isVendorArea = pathname.startsWith('/dashboard') || pathname.startsWith('/onboarding')
  const isCustomerMessages = pathname === '/messages' || pathname.startsWith('/messages/')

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
    user = result.data.user
  } catch {
    // Network failure: let the page-level guard decide. It shows a friendly login redirect.
    return response
  }

  const isAuthPage = pathname === '/login' || pathname === '/signup'

  if (!user && (isVendorArea || isCustomerMessages)) {
    const target = request.nextUrl.clone()
    target.pathname = '/login'
    target.search = ''
    target.searchParams.set('next', `${pathname}${search}`)
    return redirectWithCookies(target, response)
  }

  if (user && isAuthPage) {
    const target = request.nextUrl.clone()
    target.pathname = safeNextPath(request.nextUrl.searchParams.get('next'), '/dashboard')
    target.search = ''
    return redirectWithCookies(target, response)
  }

  return response
}

export const config = {
  matcher: ['/dashboard/:path*', '/onboarding', '/messages/:path*', '/login', '/signup'],
}
