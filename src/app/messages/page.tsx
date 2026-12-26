import type { Metadata } from 'next'
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { getCustomerThreads } from '@/lib/data/chat'
import { CustomerShell } from '@/features/customer/components/CustomerShell'

export const metadata: Metadata = {
  title: 'My conversations',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function MessagesPage() {
  await requireUser('/messages')
  const threads = await getCustomerThreads()

  return (
    <CustomerShell unreadCount={threads.filter((thread) => thread.unread).length}>
      <main id="main" className="mx-auto min-h-[calc(100dvh-68px)] max-w-3xl px-5 py-8 sm:px-8">
        <h1 className="display text-[2.2rem]">My conversations</h1>
        {threads.length === 0 ? (
          <div className="mt-8 rounded-[28px] border border-line bg-cream px-6 py-14 text-center">
            <MessageCircle className="mx-auto text-muted" aria-hidden="true" size={28} />
            <p className="mt-4 text-sm text-muted">You haven’t started a shop conversation yet.</p>
            <Link href="/marketplace" className="btn btn-primary mt-6">Explore the marketplace</Link>
          </div>
        ) : (
          <ul className="mt-7 space-y-3">
            {threads.map((thread) => (
              <li key={thread.id}>
                <Link
                  href={`/messages/${thread.id}`}
                  className="flex min-h-20 items-center justify-between rounded-[20px] border border-line bg-cream px-5 transition-colors hover:border-ink/25"
                >
                  <div>
                    <p className="font-semibold">{thread.storefront.name}</p>
                    <p className="mt-1 text-xs text-muted">
                      {thread.status === 'open' ? 'Conversation open' : 'Conversation closed'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {thread.unread ? <span className="pill bg-lime text-ink">New reply</span> : null}
                    <span className="text-xs text-muted">{new Date(thread.lastMessageAt).toLocaleDateString()}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </CustomerShell>
  )
}
