import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Wordmark } from '@/components/Wordmark'
import { signOutAction } from '@/features/auth/actions'
import { CustomerShell } from '@/features/customer/components/CustomerShell'
import { SettingsForms } from '@/features/settings/components/SettingsForms'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Settings',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/settings')

  const storefront = await getStorefrontForOwner(user.id)
  const isVendor = Boolean(storefront) || user.user_metadata?.account_type === 'vendor'
  let chatEmailNotifications = true
  if (isVendor) {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from('vendor_preferences')
      .select('chat_email_notifications')
      .eq('owner_id', user.id)
      .maybeSingle()
    if (error) {
      console.error('[settings] vendor notification preference lookup failed:', error.message)
      throw new Error('Could not load vendor notification preferences.')
    }
    chatEmailNotifications = data?.chat_email_notifications ?? true
  }

  const displayName =
    typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : ''
  const preferredArea =
    typeof user.user_metadata?.preferred_area === 'string' ? user.user_metadata.preferred_area : ''
  const savedTheme = user.user_metadata?.theme
  const theme = savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system' ? savedTheme : 'system'

  const content = (
    <main id="main" className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      <p className="eyebrow text-muted">Your account</p>
      <h1 className="display mt-2 text-[2.3rem] sm:text-[3rem]">Settings</h1>
      <p className="mt-3 text-sm text-muted">{user.email}</p>

      {isVendor ? (
        <div className="my-6 flex flex-wrap gap-3">
          {storefront ? (
            <Link href="/dashboard/storefront" className="btn btn-outline">Edit shop profile</Link>
          ) : (
            <Link href="/onboarding" className="btn btn-outline">Continue shop setup</Link>
          )}
        </div>
      ) : (
        <section className="card mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-semibold">Want to sell on Urua?</h2>
            <p className="mt-1 text-sm text-muted">Open a shop using this same account.</p>
          </div>
          <Link href="/onboarding" className="btn btn-outline self-start sm:self-auto">
            Open a shop
          </Link>
        </section>
      )}

      <div className="mt-7">
        <SettingsForms
          displayName={displayName}
          preferredArea={preferredArea}
          theme={theme}
          showPreferredArea={!isVendor}
          chatEmailNotifications={chatEmailNotifications}
          showVendorNotifications={isVendor}
        />
      </div>
    </main>
  )

  if (!isVendor) return <CustomerShell>{content}</CustomerShell>

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="border-b border-line bg-cream">
        <div className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Wordmark href={storefront ? '/dashboard' : '/onboarding'} />
          <div className="flex items-center gap-3">
            <Link href={storefront ? '/dashboard' : '/onboarding'} className="text-sm font-semibold underline underline-offset-4">
              {storefront ? 'Dashboard' : 'Shop setup'}
            </Link>
            <form action={signOutAction}>
              <button type="submit" className="btn btn-outline min-h-10 px-4 text-sm">Log out</button>
            </form>
          </div>
        </div>
      </header>
      {content}
    </div>
  )
}
