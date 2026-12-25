import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Wordmark } from '@/components/Wordmark'
import { ReportForm } from '@/features/reports/components/ReportForm'
import { getCurrentUser } from '@/lib/auth'
import { getPublicStorefrontBySlug } from '@/lib/data/storefronts'
import { notFound } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Report a shop',
  robots: { index: false, follow: false },
}

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string; thread?: string }>
}) {
  const params = await searchParams
  if (!params.slug) notFound()
  const shop = await getPublicStorefrontBySlug(params.slug)
  if (!shop) notFound()
  const user = await getCurrentUser()
  if (!user) {
    const destination = `/report?slug=${encodeURIComponent(shop.slug)}${params.thread ? `&thread=${encodeURIComponent(params.thread)}` : ''}`
    redirect(`/signup?kind=customer&next=${encodeURIComponent(destination)}`)
  }

  return (
    <main id="main" className="mx-auto min-h-dvh max-w-xl px-5 py-6 sm:px-8">
      <Wordmark href="/" />
      <h1 className="display mt-10 text-[2.2rem]">Report {shop.name}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Tell us what happened. Your report goes to Urua support, not to the shop.
      </p>
      <div className="mt-7">
        <ReportForm slug={shop.slug} threadId={params.thread} />
      </div>
    </main>
  )
}
