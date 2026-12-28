import type { Metadata } from 'next'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { SetupNotice } from '@/features/auth/components/SetupNotice'
import { SignUpForm } from '@/features/auth/components/SignUpForm'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { allowlistedNextPath } from '@/lib/redirects'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Open your shop',
  description: 'Create a free Urua account and get one link for your storefront.',
  robots: { index: false, follow: false },
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; next?: string }>
}) {
  const params = await searchParams
  const customerIntent = params.kind === 'customer'
  const next = allowlistedNextPath(params.next, customerIntent ? '/marketplace' : '/onboarding')

  if (!isSupabaseConfigured()) {
    return (
      <AuthShell audience={customerIntent ? 'customer' : 'vendor'}>
        <SetupNotice />
      </AuthShell>
    )
  }

  return (
    <AuthShell audience={customerIntent ? 'customer' : 'vendor'}>
      <p className="eyebrow text-muted">{customerIntent ? 'Customer account' : 'Open your shop'}</p>
      <h1 className="display mt-4 text-[2.35rem] sm:text-[2.75rem]">
        {customerIntent ? 'Keep your conversations in one place.' : 'Start with one link.'}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        {customerIntent
          ? 'Create an account to message this shop and get replies in your Urua inbox.'
          : 'Create a free account. Next, you’ll add your shop name, WhatsApp number and first products.'}
      </p>

      <nav aria-label="Choose account type" className="mt-7 grid grid-cols-2 rounded-full border border-line bg-paper p-1">
        <Link
          href={`/signup${params.next ? `?next=${encodeURIComponent(params.next)}` : ''}`}
          aria-current={!customerIntent ? 'page' : undefined}
          className={`inline-flex min-h-11 items-center justify-center rounded-full px-3 text-sm font-semibold ${
            !customerIntent ? 'bg-cream text-ink shadow-sm' : 'text-muted'
          }`}
        >
          I&apos;m selling
        </Link>
        <Link
          href={`/signup?kind=customer${params.next ? `&next=${encodeURIComponent(params.next)}` : ''}`}
          aria-current={customerIntent ? 'page' : undefined}
          className={`inline-flex min-h-11 items-center justify-center rounded-full px-3 text-sm font-semibold ${
            customerIntent ? 'bg-cream text-ink shadow-sm' : 'text-muted'
          }`}
        >
          I&apos;m shopping
        </Link>
      </nav>

      <SignUpForm intent={customerIntent ? 'customer' : 'vendor'} next={next} />

      {!customerIntent ? (
        <p className="mt-8 text-center text-xs leading-relaxed text-muted">
          No card needed. No commission. Your storefront stays online after your Status disappears.
        </p>
      ) : null}
    </AuthShell>
  )
}
