import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { LogInForm } from '@/features/auth/components/LogInForm'
import { SetupNotice } from '@/features/auth/components/SetupNotice'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { allowlistedNextPath } from '@/lib/redirects'
import { getAccountHomePath, getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to manage your Urua storefront.',
  robots: { index: false, follow: false },
}

interface LoginPageProps {
  searchParams: Promise<{ next?: string; kind?: string; message?: string; setup?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const configured = isSupabaseConfigured()
  const next = allowlistedNextPath(params.next, '')
  const isCustomerNext =
    params.kind === 'customer' ||
    next.startsWith('/messages') ||
    next.startsWith('/marketplace')

  if (!configured) {
    return (
      <AuthShell audience={isCustomerNext ? 'customer' : params.next ? 'vendor' : 'general'}>
        <SetupNotice />
      </AuthShell>
    )
  }

  const user = await getCurrentUser()
  if (user) redirect(await getAccountHomePath(user))

  const notice =
    params.message === 'check-email'
      ? {
          tone: 'success' as const,
          title: 'Check your email.',
          body: 'We sent a link to confirm your account. Open it, then come back and log in. If you cannot find it, check your spam folder.',
        }
      : params.message === 'link-expired'
        ? {
            tone: 'error' as const,
            title: 'That link has expired.',
            body: 'Log in below, or sign up again if you still need to confirm your email.',
          }
        : null

  return (
    <AuthShell audience={isCustomerNext ? 'customer' : params.next ? 'vendor' : 'general'}>
      <p className="eyebrow text-muted">{isCustomerNext ? 'Urua account' : 'Welcome'}</p>
      <h1 className="display mt-4 text-[2.35rem] sm:text-[2.75rem]">Welcome back.</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        {isCustomerNext
          ? 'Log in to continue your conversation with this shop.'
          : 'Log in to continue to your Urua account.'}
      </p>

      {notice ? (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={
            notice.tone === 'error'
              ? 'mt-6 rounded-2xl border border-danger/15 bg-danger-soft px-4 py-3.5 text-sm leading-relaxed text-danger'
              : 'mt-6 rounded-2xl border border-success/15 bg-success-soft px-4 py-3.5 text-sm leading-relaxed text-success'
          }
        >
          <p className="font-semibold">{notice.title}</p>
          <p className="mt-1">{notice.body}</p>
        </div>
      ) : null}

      <LogInForm next={next} />

      <p className="mt-8 text-center text-xs leading-relaxed text-muted">
        {isCustomerNext ? (
          <>
            New to Urua?{' '}
            <Link
              href={`/signup?kind=customer${next ? `&next=${encodeURIComponent(next)}` : ''}`}
              className="font-semibold text-ink underline decoration-line-strong underline-offset-4"
            >
              Create a customer account
            </Link>
          </>
        ) : (
          <>
            Need an account? Choose whether you&apos;re shopping or selling when you sign up.{' '}
            <Link href="/" className="underline decoration-line-strong underline-offset-2 hover:text-ink">
              Back to home
            </Link>
          </>
        )}
      </p>
    </AuthShell>
  )
}
