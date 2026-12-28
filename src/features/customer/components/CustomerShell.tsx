import type { ReactNode } from 'react'
import Link from 'next/link'
import { Heart, MapPin, Search } from 'lucide-react'
import { Wordmark } from '@/components/Wordmark'
import { CustomerNavigation } from '@/features/customer/components/CustomerNavigation'
import { signOutAction } from '@/features/auth/actions'
import { getCurrentUser } from '@/lib/auth'
import { getCustomerThreads } from '@/lib/data/chat'

export async function CustomerShell({
  children,
  unreadCount: existingUnreadCount,
  marketplaceHeader = false,
  hideHeader = false,
  searchQuery = '',
  locationLabel = 'Nigeria · All',
}: {
  children: ReactNode
  unreadCount?: number
  marketplaceHeader?: boolean
  hideHeader?: boolean
  searchQuery?: string
  locationLabel?: string
}) {
  const user = await getCurrentUser()
  const threads = user && existingUnreadCount === undefined ? await getCustomerThreads() : []
  const unreadCount = existingUnreadCount ?? threads.filter((thread) => thread.unread).length
  const displayName =
    typeof user?.user_metadata?.display_name === 'string' && user.user_metadata.display_name.trim()
      ? user.user_metadata.display_name.trim()
      : user?.email ?? 'Your account'

  return (
    <div className="min-h-dvh bg-paper text-ink">
      {!hideHeader ? <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur-md">
        <div className={`mx-auto flex max-w-7xl items-center gap-3 px-5 sm:px-8 ${marketplaceHeader ? 'min-h-[68px]' : 'min-h-[68px] justify-between'}`}>
          {marketplaceHeader ? (
            <>
              <div className="flex shrink-0 items-center gap-2">
                <Wordmark href="/marketplace" />
                <span className="hidden rounded-full border border-line px-3 py-1 text-xs text-muted sm:inline-flex">
                  Marketplace
                </span>
              </div>
              <form action="/marketplace" method="get" className="ml-auto flex min-w-0 flex-1 max-w-xl">
                <label className="relative w-full">
                  <span className="sr-only">Search products or shops</span>
                  <Search aria-hidden="true" size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    name="q"
                    type="search"
                    defaultValue={searchQuery}
                    placeholder="Search products or shops"
                    className="field-input h-11 min-h-11 pl-10 pr-4"
                  />
                </label>
              </form>
              <Link
                href="/marketplace?location=*"
                className="hidden min-h-11 items-center gap-1.5 rounded-full border border-line px-3 text-sm text-muted lg:inline-flex"
              >
                <MapPin aria-hidden="true" size={16} />
                {locationLabel}
              </Link>
              <Link href="/onboarding" className="hidden min-h-11 shrink-0 items-center rounded-full bg-ink px-4 text-sm font-semibold text-cream md:inline-flex">
                Open your own shop
              </Link>
              <button type="button" aria-label="Saved listings" className="icon-btn hidden h-11 w-11 lg:inline-flex">
                <Heart aria-hidden="true" size={18} />
              </button>
            </>
          ) : (
            <>
              <Wordmark href="/marketplace" />
              <CustomerNavigation unreadCount={unreadCount} />
              <Link href="/onboarding" className="hidden text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink lg:inline">
                Open a shop
              </Link>
            </>
          )}
          <form action={signOutAction} className="md:hidden">
            <button type="submit" className="min-h-11 rounded-full border border-line px-3 text-xs font-semibold">
              Log out
            </button>
          </form>
          <details className="relative md:hidden">
            <summary className="max-w-32 cursor-pointer truncate rounded-full border border-line px-3 py-2 text-xs font-semibold">
              {displayName}
            </summary>
            <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-2xl border border-line bg-cream p-2 shadow-card">
              <a href="/settings" className="block rounded-xl px-3 py-2.5 text-sm hover:bg-paper">
                Settings
              </a>
              <a href="/onboarding" className="block rounded-xl px-3 py-2.5 text-sm hover:bg-paper">
                Open a shop
              </a>
              <form action={signOutAction}>
                <button type="submit" className="w-full rounded-xl px-3 py-2.5 text-left text-sm hover:bg-paper">
                  Log out
                </button>
              </form>
            </div>
          </details>
          <div className="hidden min-w-0 items-center gap-3 md:flex">
            <span className="max-w-40 truncate text-xs text-muted" title={displayName}>{displayName}</span>
            <form action={signOutAction}>
              <button type="submit" className="btn btn-outline min-h-10 px-4 text-sm">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header> : null}
      {marketplaceHeader || hideHeader ? <CustomerNavigation unreadCount={unreadCount} /> : null}
      <div className="pb-20 md:pb-0">{children}</div>
    </div>
  )
}
