import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { LogInForm } from '@/features/auth/components/LogInForm'
import { SetupNotice } from '@/features/auth/components/SetupNotice'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { safeNextPath } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to manage your Urua storefront.',
  robots: { index: false, follow: false },
}

interface LoginPageProps {
  searchParams: Promise<{ next?: string; message?: string; setup?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const next = safeNextPath(params.next, '/dashboard')
  const configured = isSupabaseConfigured()

  if (!configured) {
    return (
      <AuthShell>
        <SetupNotice />
      </AuthShell>
    )
  }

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
    <AuthShell>
      <p className="eyebrow text-muted">{next.startsWith('/messages') ? 'Urua account' : 'Vendor login'}</p>
      <h1 className="display mt-4 text-[2.35rem] sm:text-[2.75rem]">Welcome back.</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        {next.startsWith('/messages')
          ? 'Log in to continue your conversation with this shop.'
          : 'Log in to manage your shop, products and shareable link.'}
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
        By continuing, you agree to keep your shop details accurate and respectful.{' '}
        <Link href="/" className="underline decoration-line-strong underline-offset-2 hover:text-ink">
          Back to home
        </Link>
      </p>
    </AuthShell>
  )
}
