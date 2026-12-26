import { MapPin, Package } from 'lucide-react'
import Link from 'next/link'
import { ShopAvatar } from '@/components/ShopAvatar'
import type { MarketplaceShop } from '@/lib/data/marketplace'

export function MarketplaceShopCard({ shop }: { shop: MarketplaceShop }) {
  return (
    <li>
      <Link
        href={`/s/${shop.slug}`}
        className="card flex h-full flex-col gap-4 p-5 transition-shadow hover:shadow-card focus-visible:outline-offset-4 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <ShopAvatar name={shop.name} logoPath={shop.logoPath} accent={shop.accent} size="md" />
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold">{shop.name}</h2>
            {shop.serviceArea ? (
              <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted">
                <MapPin aria-hidden="true" size={13} />
                {shop.serviceArea}
              </p>
            ) : null}
          </div>
        </div>

        <p className="line-clamp-3 min-h-[3.75rem] text-sm leading-relaxed text-muted">
          {shop.bio || 'Browse the collection and message the vendor directly.'}
        </p>

        <p className="mt-auto flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Package aria-hidden="true" size={14} />
          {shop.productCount} {shop.productCount === 1 ? 'product' : 'products'}
          <span aria-hidden="true">·</span>
          {shop.inStockCount} in stock
        </p>
      </Link>
    </li>
  )
}
