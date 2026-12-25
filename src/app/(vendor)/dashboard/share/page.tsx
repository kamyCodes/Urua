import type { Metadata } from 'next'
import { ExternalLink, MessageCircle } from 'lucide-react'
import { redirect } from 'next/navigation'
import { PageHeader } from '@/components/PageHeader'
import { ShareActions } from '@/features/share/components/ShareActions'
import { getCurrentUser } from '@/lib/auth'
import { listVendorProducts } from '@/lib/data/products'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { initialsFor } from '@/lib/format'
import { getAccent } from '@/lib/palette'
import { storefrontUrl } from '@/lib/site'
import { formatNaira } from '@/lib/format'
import { responsiveImage } from '@/lib/supabase/storage'
import { productShareMessage, shopShareMessage } from '@/lib/whatsapp'

export const metadata: Metadata = {
  title: 'Share your link',
}

const TIPS = [
  {
    title: 'Post it with a new photo',
    body: 'Share your newest piece on WhatsApp Status, then add your link so people can browse the rest of the shop.',
  },
  {
    title: 'Drop it in group chats',
    body: 'One link shows your full collection. You can stop posting ten photos in a row.',
  },
  {
    title: 'Keep it for repeat customers',
    body: 'Save it in your bio or quick replies. Your shop stays online long after a 24-hour Status expires.',
  },
]

export default async function SharePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/dashboard/share')

  const shop = await getStorefrontForOwner(user.id)
  if (!shop) redirect('/onboarding')

  const products = await listVendorProducts(shop.id)
  const publicUrl = storefrontUrl(shop.slug)
  const palette = getAccent(shop.accent)
  const coverProduct = products.find((product) => product.isVisible && product.images[0])
  const cover = coverProduct?.images[0] ? responsiveImage(coverProduct.images[0]) : null
  const visibleProducts = products.filter((product) => product.isVisible)

  const whatsappShareLink = `https://wa.me/?text=${encodeURIComponent(shopShareMessage(shop.name, publicUrl))}`

  return (
    <div>
      <PageHeader
        eyebrow="Share"
        title="One link. Everywhere."
        description="Post this link on WhatsApp Status, in group chats, or send it directly to a customer. Unlike a Status, it stays live."
      />

      <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-5">
          <section aria-labelledby="shop-link-title" className="card p-6 sm:p-8">
            <h2 id="shop-link-title" className="eyebrow text-muted">
              Your shop link
            </h2>
            <p className="mt-3 break-all text-[1.35rem] font-semibold leading-snug tracking-[-0.03em] sm:text-[1.75rem]">
              {publicUrl.replace(/^https?:\/\//, '')}
            </p>

            <ShareActions url={publicUrl} shopName={shop.name} className="mt-6" />

            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-line pt-5">
              <a
                href={whatsappShareLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                <MessageCircle aria-hidden="true" size={17} />
                Send in WhatsApp
              </a>
              <a
                href={`/s/${shop.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                <ExternalLink aria-hidden="true" size={17} />
                Open shop
              </a>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              On phones, &ldquo;Share shop&rdquo; opens your native share sheet so you can post straight to WhatsApp
              Status. On a laptop, it copies the link for you.
            </p>
          </section>

          <section aria-labelledby="share-tips-title" className="card p-6 sm:p-8">
            <h2 id="share-tips-title" className="text-base font-semibold tracking-[-0.015em]">
              How to make the link work for you
            </h2>
            <ol className="mt-5 space-y-5">
              {TIPS.map((tip, index) => (
                <li key={tip.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold tabular-nums text-ink"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{tip.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{tip.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {visibleProducts.length > 0 ? (
            <section aria-labelledby="product-share-title" className="card p-6 sm:p-8">
              <h2 id="product-share-title" className="text-base font-semibold tracking-[-0.015em]">
                Share a product directly
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Send one product link or copy a ready-to-post WhatsApp Status message.
              </p>
              <ul className="mt-5 divide-y divide-line">
                {visibleProducts.map((product) => {
                  const productUrl = `${publicUrl}/p/${product.id}`
                  const image = product.images[0] ? responsiveImage(product.images[0]) : null
                  const shareText = productShareMessage(product.name, shop.name, product.priceNaira, productUrl)
                  return (
                    <li key={product.id} className="py-5 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-paper">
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
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{product.name}</p>
                          <p className="mt-1 text-xs text-muted">
                            {formatNaira(product.priceNaira)} · {product.inStock ? 'In stock' : 'Sold out'}
                          </p>
                        </div>
                      </div>
                      <ShareActions
                        url={productUrl}
                        shopName={`${product.name} from ${shop.name}`}
                        shareText={shareText}
                        shareLabel="Share product"
                        className="mt-3"
                      />
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-8" aria-label="WhatsApp link preview">
          <p className="eyebrow px-1 text-muted">When you share it</p>

          <div className="mt-3 rounded-[28px] bg-[#e6eee0] p-3 shadow-card">
            <div className="ml-auto max-w-[300px] rounded-[20px] rounded-tr-[6px] bg-[#d9fdd3] p-2 shadow-sm">
              <div className="overflow-hidden rounded-[14px] bg-white/75">
                <div
                  className="relative aspect-[1.91/1] w-full overflow-hidden"
                  style={{ backgroundColor: palette.soft }}
                >
                  {cover ? (
                    <img
                      src={cover.md}
                      srcSet={cover.srcSet}
                      sizes="290px"
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span
                        aria-hidden="true"
                        className="flex h-16 w-16 items-center justify-center rounded-full text-xl font-semibold"
                        style={{ backgroundColor: palette.base, color: palette.onBase }}
                      >
                        {initialsFor(shop.name)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="px-3 py-2.5">
                  <p className="truncate text-[13px] font-semibold text-[#111b21]">{shop.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#667781]">
                    {shop.bio || 'Browse my products and chat with me on WhatsApp.'}
                  </p>
                  <p className="mt-1.5 truncate text-[11px] text-[#667781]">
                    {publicUrl.replace(/^https?:\/\//, '')}
                  </p>
                </div>
              </div>
              <p className="px-2 pb-0.5 pt-1.5 text-[13px] leading-snug text-[#111b21]">
                Check out {shop.name} on Urua
              </p>
              <p className="px-2 pt-0.5 text-right text-[10px] text-[#667781]">now</p>
            </div>
          </div>

          <p className="mt-3 px-1 text-xs leading-relaxed text-muted">
            WhatsApp reads your shop name, bio and cover photo to build this preview. If you update them, the
            preview updates too. Add a product photo to give it a strong cover.
          </p>
        </aside>
      </div>
    </div>
  )
}
