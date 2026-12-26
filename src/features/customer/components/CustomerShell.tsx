import type { ReactNode } from 'react'
import Link from 'next/link'
import { Wordmark } from '@/components/Wordmark'
import { CustomerNavigation } from '@/features/customer/components/CustomerNavigation'
import { signOutAction } from '@/features/auth/actions'
import { getCurrentUser } from '@/lib/auth'
import { getCustomerThreads } from '@/lib/data/chat'

export async function CustomerShell({
  children,
  unreadCount: existingUnreadCount,
}: {
  children: ReactNode
  unreadCount?: number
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
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Wordmark href="/marketplace" />
          <CustomerNavigation unreadCount={unreadCount} />
          <Link href="/onboarding" className="hidden text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink lg:inline">
            Open a shop
          </Link>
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
      </header>
      <div className="pb-20 md:pb-0">{children}</div>
    </div>
  )
}
