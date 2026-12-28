import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Wordmark } from '@/components/Wordmark'
import { StorefrontForm } from '@/features/storefront/components/StorefrontForm'
import { signOutAction } from '@/features/auth/actions'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { getSiteUrl } from '@/lib/site'
import Link from 'next/link'
import { DraftStoreBuilder } from '@/features/onboarding/components/DraftStoreBuilder'

export const metadata: Metadata = {
  title: 'Create your shop',
  description: 'Set up your Urua storefront in a few minutes.',
  robots: { index: false, follow: false },
}

// Onboarding reads the signed-in vendor's session, so it must never be prerendered at build time.
export const dynamic = 'force-dynamic'

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ resume?: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/onboarding')

  const existing = await getStorefrontForOwner(user.id)
  if (existing) redirect('/dashboard')
  const params = await searchParams
  if (params.resume === '1') {
    return <DraftStoreBuilder resume userId={user.id} />
  }

  const siteHost = getSiteUrl().replace(/^https?:\/\//, '')

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <Wordmark href="/" />
        <div className="flex items-center gap-3">
          <Link href="/settings" className="text-sm font-semibold underline underline-offset-4">Settings</Link>
          <form action={signOutAction}>
            <button type="submit" className="btn btn-outline">
              Log out
            </button>
          </form>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-6 sm:px-8 sm:pt-10">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-2 text-muted">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ink" />
            Set up your shop
          </p>
          <h1 className="display mt-4 text-[2.5rem] sm:text-[3.25rem]">Let&rsquo;s open your shop.</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
            Add a few details and your storefront link is ready. You can add products straight after this step.
          </p>
        </div>

        <div className="mt-9">
          <StorefrontForm
            mode="create"
            userId={user.id}
            siteHost={siteHost}
            initial={{
              name: '',
              slug: '',
              bio: '',
              serviceArea: '',
              deliveryInfo: '',
              publicContactEmail: '',
              whatsapp: '',
              accent: 'ink',
              logoPath: null,
              logoUrl: null,
            }}
          />
        </div>
      </main>
    </div>
  )
}
