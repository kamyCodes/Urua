import type { Metadata } from 'next'
import { ArrowRight, CalendarDays, Eye, MessageCircle, Package, Plus, Sparkles, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { ViewsChart } from '@/features/dashboard/components/ViewsChart'
import { ShareActions } from '@/features/share/components/ShareActions'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontAnalytics } from '@/lib/data/analytics'
import { getUnreadVendorThreadCount } from '@/lib/data/chat'
import { listVendorProducts } from '@/lib/data/products'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { formatCount } from '@/lib/format'
import { responsiveImage } from '@/lib/supabase/storage'
import { storefrontUrl } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Overview',
}

interface OverviewPageProps {
  searchParams: Promise<{ welcome?: string }>
}

function StatCard({
  label,
  value,
  helper,
  icon,
}: {
  label: string
  value: number
  helper: string
  icon: ReactNode
}) {
  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-ink"
        >
          {icon}
        </span>
      </div>
      <p className="mt-4 text-[2.35rem] font-semibold leading-none tracking-[-0.045em] tabular-nums">
        {formatCount(value)}
      </p>
      <p className="mt-3 text-xs leading-relaxed text-muted">{helper}</p>
    </div>
  )
}

export default async function OverviewPage({ searchParams }: OverviewPageProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/dashboard')

  const shop = await getStorefrontForOwner(user.id)
  if (!shop) redirect('/onboarding')

  const [products, analytics, unreadMessages, params] = await Promise.all([
    listVendorProducts(shop.id),
    getStorefrontAnalytics(shop.id),
    getUnreadVendorThreadCount(shop.id),
    searchParams,
  ])

  const showWelcome = params.welcome === '1'
  const publicUrl = storefrontUrl(shop.slug)
  const last7Total = analytics.viewsLast7Days.reduce((sum, day) => sum + day.views, 0)
  const productById = new Map(products.map((product) => [product.id, product]))
  const maxTaps = Math.max(1, ...analytics.tapsByProduct.map((tap) => tap.taps))

  return (
    <div>
      <PageHeader
        eyebrow="Dashboard"
        title="Overview"
        description={`A quick look at how ${shop.name} is doing.`}
        actions={
          <Link href="/dashboard/products/new" className="btn btn-primary">
            <Plus aria-hidden="true" size={18} />
            Add product
          </Link>
        }
      />

      {showWelcome ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-[24px] border border-success/15 bg-success-soft px-4 py-4 text-success sm:px-5"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-ink">
            <Sparkles aria-hidden="true" size={18} />
          </span>
          <div>
            <p className="text-sm font-semibold">Your shop is live.</p>
            <p className="mt-0.5 text-sm leading-relaxed text-success/85">
              Add your first products, then copy your link below and post it on WhatsApp Status.
            </p>
          </div>
        </div>
      ) : null}

      {(!shop.name || !shop.slug || products.length === 0) ? (
        <section aria-labelledby="setup-progress-title" className="mt-5 rounded-[24px] border border-line bg-cream p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="eyebrow text-muted">Setup progress</p>
              <h2 id="setup-progress-title" className="mt-2 text-lg font-semibold">Here&apos;s what&apos;s holding you up</h2>
              <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success-soft text-success">✓</span>
                  Store name and link saved
                </li>
                {products.length > 0 ? (
                  <li className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success-soft text-success">✓</span>
                    First product added
                  </li>
                ) : (
                  <li className="flex items-center gap-2 text-muted">
                    <span className="h-5 w-5 rounded-full border border-line" />
                    First product not added
                  </li>
                )}
              </ul>
            </div>
            {products.length === 0 ? (
              <Link href="/dashboard/products/new" className="btn btn-primary shrink-0">
                Add first product
              </Link>
            ) : (
              <Link href="/dashboard/storefront" className="btn btn-outline shrink-0">
                Review store details
              </Link>
            )}
          </div>
        </section>
      ) : null}

      <section aria-label="Shop numbers" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total shop views"
          value={analytics.totalViews}
          helper="Every time someone opens your storefront."
          icon={<Eye size={17} />}
        />
        <StatCard
          label="Views this week"
          value={last7Total}
          helper="The last 7 days, including today."
          icon={<CalendarDays size={17} />}
        />
        <StatCard
          label="WhatsApp taps"
          value={analytics.totalTaps}
          helper="Taps on any WhatsApp button, all time."
          icon={<MessageCircle size={17} />}
        />
        <Link href="/dashboard/messages" className="block rounded-[24px] focus-visible:outline-offset-4">
          <StatCard
            label="Unread chats"
            value={unreadMessages}
            helper={unreadMessages === 1 ? 'One customer is waiting for a reply.' : 'Customer conversations needing your attention.'}
            icon={<MessageCircle size={17} />}
          />
        </Link>
      </section>

      {products.length === 0 ? (
        <div className="mt-5 flex flex-col gap-4 rounded-[24px] border border-dashed border-line-strong bg-cream/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-base font-semibold tracking-[-0.015em]">
              Your shop is live, but it&rsquo;s empty.
            </p>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              Add your first product so customers have something to browse when they open your link.
            </p>
          </div>
          <Link href="/dashboard/products/new" className="btn btn-primary shrink-0">
            <Plus aria-hidden="true" size={18} />
            Add your first product
          </Link>
        </div>
      ) : null}

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <ViewsChart days={analytics.viewsLast7Days} />

        <section aria-labelledby="share-card-title" className="card flex h-full flex-col p-5 sm:p-7">
          <div>
            <h2 id="share-card-title" className="text-base font-semibold tracking-[-0.015em]">
              Your shop link
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Post it on Status or send it to a customer. Unlike a Status, it stays online.
            </p>
          </div>
          <ShareActions url={publicUrl} shopName={shop.name} className="mt-5" />
          <Link
            href="/dashboard/share"
            className="mt-auto inline-flex min-h-12 items-center gap-1.5 self-start pt-3 text-sm font-semibold underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
          >
            Share tips and link preview
            <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </section>
      </div>

      <section aria-labelledby="taps-title" className="card mt-5 p-5 sm:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div>
            <h2 id="taps-title" className="text-base font-semibold tracking-[-0.015em]">
              WhatsApp taps by product
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Each tap on a product&rsquo;s WhatsApp button counts once.
            </p>
          </div>
          <span className="pill self-start bg-paper text-muted">
            <TrendingUp aria-hidden="true" size={13} />
            Sorted by taps
          </span>
        </div>

        {analytics.tapsByProduct.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-line bg-paper/50 px-5 py-8 text-center">
            <p className="text-sm font-semibold">No WhatsApp taps yet.</p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted">
              {products.length === 0
                ? 'Add a product first. Then each tap on its WhatsApp button will show up here.'
                : 'When a customer taps a product’s WhatsApp button, it will show up here.'}
            </p>
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-line">
            {analytics.tapsByProduct.map((tap) => {
              const product = productById.get(tap.productId)
              const image = product?.images[0] ? responsiveImage(product.images[0]) : null
              return (
                <li key={tap.productId} className="flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-paper-deep/70">
                    {image ? (
                      <img
                        src={image.sm}
                        srcSet={image.srcSet}
                        sizes="48px"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package aria-hidden="true" size={18} className="text-muted/50" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-sm font-semibold">{tap.productName}</p>
                      <p className="shrink-0 text-sm font-semibold tabular-nums">
                        {formatCount(tap.taps)}{' '}
                        <span className="text-xs font-medium text-muted">
                          {tap.taps === 1 ? 'tap' : 'taps'}
                        </span>
                      </p>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{
                          width:
                            tap.taps > 0 ? `${Math.max(4, Math.round((tap.taps / maxTaps) * 100))}%` : '0%',
                        }}
                      />
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
