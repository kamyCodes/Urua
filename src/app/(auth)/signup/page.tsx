import type { Metadata } from 'next'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { SetupNotice } from '@/features/auth/components/SetupNotice'
import { SignUpForm } from '@/features/auth/components/SignUpForm'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export const metadata: Metadata = {
  title: 'Open your shop',
  description: 'Create a free Urua account and get one link for your storefront.',
  robots: { index: false, follow: false },
}

export default function SignUpPage() {
  if (!isSupabaseConfigured()) {
    return (
      <AuthShell>
        <SetupNotice />
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <p className="eyebrow text-muted">Open your shop</p>
      <h1 className="display mt-4 text-[2.35rem] sm:text-[2.75rem]">Start with one link.</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        Create a free account. Next, you&apos;ll add your shop name, WhatsApp number and first products.
      </p>

      <SignUpForm />

      <p className="mt-8 text-center text-xs leading-relaxed text-muted">
        No card needed. No commission. Your storefront stays online after your Status disappears.
      </p>
    </AuthShell>
  )
}
