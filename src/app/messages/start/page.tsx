import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { redirect } from 'next/navigation'
import { StartChatForm } from '@/features/chat/components/StartChatForm'
import { getCurrentUser } from '@/lib/auth'
import { getPublicStorefrontBySlug } from '@/lib/data/storefronts'
import { Wordmark } from '@/components/Wordmark'

export const metadata: Metadata = {
  title: 'Start a conversation',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function StartChatPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string; product?: string }>
}) {
  const params = await searchParams
  if (!params.slug) notFound()
  const shop = await getPublicStorefrontBySlug(params.slug)
  if (!shop) notFound()
  const user = await getCurrentUser()
  if (!user) {
    const destination = `/messages/start?slug=${encodeURIComponent(shop.slug)}${params.product ? `&product=${encodeURIComponent(params.product)}` : ''}`
    redirect(`/signup?kind=customer&next=${encodeURIComponent(destination)}`)
  }

  return (
    <main id="main" className="mx-auto min-h-dvh max-w-xl px-5 py-6 sm:px-8">
      <Wordmark href="/" />
      <h1 className="display mt-10 text-[2.2rem]">Start a chat</h1>
      <p className="mt-2 text-sm text-muted">
        Your conversation stays in Urua. The shop sees your account email so it can identify your inquiry.
      </p>
      <div className="mt-7">
        <StartChatForm slug={shop.slug} productId={params.product} shopName={shop.name} />
      </div>
    </main>
  )
}
