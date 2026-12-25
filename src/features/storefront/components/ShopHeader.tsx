import { ShopAvatar } from '@/components/ShopAvatar'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { TapToChat } from '@/features/events/components/TapToChat'
import { getAccent } from '@/lib/palette'
import type { Storefront } from '@/lib/types'

interface ShopHeaderProps {
  shop: Storefront
  productCount: number
  chatUrl: string
}

/** Public storefront hero: logo, name, bio and an inline chat button on larger screens. */
export function ShopHeader({ shop, productCount, chatUrl }: ShopHeaderProps) {
  const palette = getAccent(shop.accent)

  return (
    <header className="relative overflow-hidden" style={{ backgroundColor: palette.soft }}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border-[44px] border-black/[0.035]"
      />
      <div className="relative mx-auto max-w-6xl px-5 pb-9 pt-7 sm:px-8 sm:pb-12 sm:pt-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            <ShopAvatar name={shop.name} logoPath={shop.logoPath} accent={shop.accent} size="lg" priority />
            <div className="min-w-0">
              <p className="eyebrow" style={{ color: palette.base }}>
                Always open
              </p>
              <h1 className="display mt-1.5 break-words text-[2.1rem] leading-[0.98] sm:text-[3rem] lg:text-[3.4rem]">
                {shop.name}
              </h1>
            </div>
          </div>

          <TapToChat
            href={chatUrl}
            slug={shop.slug}
            className="shop-cta hidden min-h-12 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold sm:inline-flex"
          >
            <WhatsAppIcon size={18} />
            Chat with us
          </TapToChat>
        </div>

        {shop.bio ? (
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink/75 sm:mt-6 sm:text-lg">{shop.bio}</p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-ink/55">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: palette.base }} />
            Open on WhatsApp
          </span>
          <span>
            {productCount === 0
              ? 'New pieces coming soon'
              : `${productCount} ${productCount === 1 ? 'piece' : 'pieces'}`}
          </span>
        </div>
      </div>
    </header>
  )
}
