import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { notFound, redirect } from 'next/navigation'
import { ChatPanel } from '@/features/chat/components/ChatPanel'
import { requireUser } from '@/lib/auth'
import { getThreadMessages, markChatThreadRead } from '@/lib/data/chat'
import { getStorefrontForOwner } from '@/lib/data/storefronts'

export const metadata: Metadata = {
  title: 'Conversation',
  robots: { index: false, follow: false },
}

export default async function VendorChatThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>
}) {
  const user = await requireUser('/dashboard/messages')
  const shop = await getStorefrontForOwner(user.id)
  if (!shop) redirect('/onboarding')
  const { threadId } = await params
  const { thread, messages, hasOlder } = await getThreadMessages(threadId)
  if (!thread || thread.storefrontId !== shop.id) notFound()
  await markChatThreadRead(threadId)

  return (
    <section>
      <Link
        href="/dashboard/messages"
        className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-muted"
      >
        <ChevronLeft aria-hidden="true" size={17} />
        All messages
      </Link>
      <div className="mt-4">
        <ChatPanel
          threadId={thread.id}
          senderId={user.id}
          initialMessages={messages}
          hasOlder={hasOlder}
          counterpartName={thread.customerEmail ?? 'Customer'}
          productName={thread.productName}
        />
      </div>
    </section>
  )
}
