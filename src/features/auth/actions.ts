'use server'

import { redirect } from 'next/navigation'
import type { AuthState } from '@/features/auth/types'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { getSiteUrl } from '@/lib/site'
import { firstError } from '@/lib/utils'
import { allowlistedNextPath } from '@/lib/redirects'
import { logInSchema, signUpSchema } from '@/lib/validation/auth'

function isRateLimit(error: { status?: number; code?: string; message?: string }): boolean {
  return (
    error.status === 429 ||
    error.code === 'over_request_rate_limit' ||
    Boolean(error.message && /rate limit|too many/i.test(error.message))
  )
}

function isExistingUser(error: { code?: string; message?: string }): boolean {
  return (
    error.code === 'user_already_exists' ||
    Boolean(error.message && /already registered|already exists/i.test(error.message))
  )
}

export async function signUpAction(formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) {
    return { error: 'This shop is not connected to a database yet. Add your Supabase keys, then try again.' }
  }

  const parsed = signUpSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  })

  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors
    return {
      fieldErrors: {
        email: firstError(errors.email),
        password: firstError(errors.password),
        confirmPassword: firstError(errors.confirmPassword),
      },
    }
  }

  const supabase = await createSupabaseServerClient()
  const siteUrl = getSiteUrl()
  const intent = formData.get('intent') === 'customer' ? 'customer' : 'vendor'
  const nextValue = formData.get('next')
  const next = allowlistedNextPath(
    typeof nextValue === 'string' ? nextValue : null,
    intent === 'customer' ? '/marketplace' : '/onboarding',
  )

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { account_type: intent, signup_next: encodeURIComponent(next) },
      emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  })

  if (error) {
    if (isExistingUser(error)) {
      return { error: 'An account with this email already exists. Log in instead.' }
    }
    if (isRateLimit(error)) {
      return { error: 'Too many attempts. Wait a minute, then try again.' }
    }
    console.error('[auth] sign up failed:', error.message)
    return { error: 'We could not create your account. Please try again.' }
  }

  // If email confirmation is turned off in Supabase, a session comes back immediately.
  if (data.session) {
    redirect(next)
  }

  redirect(`/login?message=check-email&next=${encodeURIComponent(next)}`)
}

export async function logInAction(formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) {
    return { error: 'This shop is not connected to a database yet. Add your Supabase keys, then try again.' }
  }

  const parsed = logInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })

  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors
    return {
      fieldErrors: {
        email: firstError(errors.email),
        password: firstError(errors.password),
      },
    }
  }

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    if (error.code === 'email_not_confirmed') {
      return { error: 'Confirm your email first. Check your inbox for the link from us.' }
    }
    if (isRateLimit(error)) {
      return { error: 'Too many attempts. Wait a minute, then try again.' }
    }
    return { error: 'Email or password is incorrect.' }
  }

  const explicitNext = formData.get('next')
  const next = typeof explicitNext === 'string' && explicitNext
    ? allowlistedNextPath(explicitNext, await getAccountLandingPath(supabase, data.user.id, data.user.user_metadata?.account_type))
    : await getAccountLandingPath(supabase, data.user.id, data.user.user_metadata?.account_type)
  redirect(next)
}

async function getAccountLandingPath(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  accountType: unknown,
): Promise<string> {
  const { data: shop, error } = await supabase
    .from('storefronts')
    .select('id')
    .eq('owner_id', userId)
    .maybeSingle()
  if (error) {
    console.error('[auth] storefront lookup after login failed:', error.message)
    throw new Error('Could not determine your account destination.')
  }
  if (shop) return '/dashboard'
  return accountType === 'vendor' ? '/onboarding' : '/marketplace'
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { error } = await supabase.auth.signOut()
      if (error) console.error('[auth] sign out failed:', error.message)
    } catch (error) {
      console.error('[auth] sign out failed:', error instanceof Error ? error.message : 'unknown error')
    }
  }
  redirect('/')
}
