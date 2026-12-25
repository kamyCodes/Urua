import type { Metadata } from 'next'
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { getVendorThreads } from '@/lib/data/chat'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Messages',
  robots: { index: false, follow: false },
}

export default async function VendorMessagesPage() {
  const user = await requireUser('/dashboard/messages')
  const shop = await getStorefrontForOwner(user.id)
  if (!shop) redirect('/onboarding')
  const threads = await getVendorThreads(shop.id)

  return (
    <section>
      <p className="eyebrow text-muted">Inbox</p>
      <h1 className="display mt-2 text-[2.1rem] sm:text-[2.5rem]">Customer messages</h1>
      {threads.length === 0 ? (
        <div className="mt-7 rounded-[28px] border border-line bg-cream px-6 py-14 text-center">
          <MessageCircle aria-hidden="true" size={28} className="mx-auto text-muted" />
          <p className="mt-4 text-sm text-muted">New conversations from customers will appear here.</p>
        </div>
      ) : (
        <ul className="mt-7 grid gap-3">
          {threads.map((thread) => (
            <li key={thread.id}>
              <Link
                href={`/dashboard/messages/${thread.id}`}
                className="flex min-h-20 items-center justify-between rounded-[20px] border border-line bg-cream px-5 transition-colors hover:border-ink/25"
              >
                <div>
                  <p className="font-semibold">{thread.customerEmail ?? 'Customer conversation'}</p>
                  <p className="mt-1 text-xs text-muted">
                    {thread.status === 'open' ? 'Open' : 'Closed'} · {thread.productId ? 'About a product' : 'General inquiry'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {thread.unread ? <span className="pill bg-lime text-ink">Unread</span> : null}
                  <span className="text-xs text-muted">{new Date(thread.lastMessageAt).toLocaleDateString()}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
