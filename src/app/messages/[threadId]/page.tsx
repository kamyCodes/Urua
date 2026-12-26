import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronLeft, Flag } from 'lucide-react'
import { ChatPanel } from '@/features/chat/components/ChatPanel'
import { getCurrentUser, requireUser } from '@/lib/auth'
import { getThreadMessages, markChatThreadRead } from '@/lib/data/chat'
import { notFound } from 'next/navigation'
import { CustomerShell } from '@/features/customer/components/CustomerShell'

export const metadata: Metadata = {
  title: 'Conversation',
  robots: { index: false, follow: false },
}

export default async function ChatThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ threadId: string }>
  searchParams: Promise<{ notification?: string }>
}) {
  await requireUser('/messages')
  const user = await getCurrentUser()
  if (!user) notFound()
  const { threadId } = await params
  const notice = await searchParams
  const { thread, messages, hasOlder } = await getThreadMessages(threadId)
  if (!thread) notFound()
  await markChatThreadRead(threadId)

  return (
    <CustomerShell>
      <main id="main" className="mx-auto min-h-[calc(100dvh-68px)] max-w-3xl px-5 py-6 sm:px-8">
        <Link href="/messages" className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-muted">
          <ChevronLeft aria-hidden="true" size={17} />
          My conversations
        </Link>
        {notice.notification === 'email-unavailable' ? (
          <p role="status" className="mt-3 rounded-2xl border border-line bg-cream px-4 py-3 text-sm text-muted">
            Your message was sent, but the shop email alert could not be delivered. You can still follow replies here.
          </p>
        ) : null}
        <div className="mt-4">
          <ChatPanel
            threadId={thread.id}
            senderId={user.id}
            initialMessages={messages}
            hasOlder={hasOlder}
            counterpartName={thread.storefront.name}
            productName={thread.productName}
          />
        </div>
        <Link
          href={`/report?slug=${encodeURIComponent(thread.storefront.slug)}&thread=${encodeURIComponent(thread.id)}`}
          className="mt-4 inline-flex min-h-12 items-center gap-2 text-sm text-muted underline underline-offset-4"
        >
          <Flag aria-hidden="true" size={15} />
          Report this conversation
        </Link>
      </main>
    </CustomerShell>
  )
}
