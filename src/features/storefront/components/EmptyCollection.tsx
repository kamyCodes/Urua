import { ShopAvatar } from '@/components/ShopAvatar'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { TapToChat } from '@/features/events/components/TapToChat'
import type { PublicStorefront } from '@/lib/types'

interface EmptyCollectionProps {
  shop: PublicStorefront
  chatUrl: string
}

/** Shown before the vendor adds products: a ghosted grid hints at what is coming. */
export function EmptyCollection({ shop, chatUrl }: EmptyCollectionProps) {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-shop-soft">
      <ul aria-hidden="true" className="grid grid-cols-2 gap-3.5 p-4 opacity-60 sm:grid-cols-4 sm:gap-5 sm:p-6">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="flex flex-col gap-2.5">
            <Skeleton className="aspect-[4/5] rounded-3xl bg-card animate-none" />
            <Skeleton className="h-3.5 w-3/4 bg-card animate-none" />
            <Skeleton className="h-3.5 w-1/3 bg-card animate-none" />
          </li>
        ))}
      </ul>

      <div className="absolute inset-0 flex items-center justify-center p-4">
        <Empty className="max-w-md flex-none rounded-3xl bg-card px-6 py-9 shadow-float ring-1 ring-foreground/10">
          <EmptyHeader>
            <EmptyMedia>
              <ShopAvatar name={shop.name} logoPath={shop.logoPath} accent={shop.accent} size="lg" />
            </EmptyMedia>
            <EmptyTitle className="display text-[1.7rem] sm:text-[2rem]">New pieces are on the way.</EmptyTitle>
            <EmptyDescription>
              {shop.name} is setting up the shop. Message on WhatsApp to ask what&apos;s available today.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <TapToChat
              href={chatUrl}
              slug={shop.slug}
              className="shop-cta inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold"
            >
              <WhatsAppIcon size={18} />
              Ask on WhatsApp
            </TapToChat>
          </EmptyContent>
        </Empty>
      </div>
    </div>
  )
}
