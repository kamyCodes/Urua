import type { AccentKey } from '@/lib/palette'
import type { MarketplaceCategory } from '@/lib/marketplace'

export interface Storefront {
  id: string
  name: string
  slug: string
  bio: string
  serviceArea: string
  deliveryInfo: string
  publicContactEmail: string | null
  whatsappNumber: string
  logoPath: string | null
  accent: AccentKey
  createdAt: string
  updatedAt: string
}

export interface ProductImage {
  id: string
  pathSm: string
  pathMd: string
  pathLg: string
  width: number
  height: number
  position: number
}

export interface Product {
  id: string
  storefrontId: string
  name: string
  description: string
  category: MarketplaceCategory
  priceNaira: number
  inStock: boolean
  isVisible: boolean
  position: number
  createdAt: string
  images: ProductImage[]
}

/** A storefront as customers see it: visible products only, in vendor order. */
export interface PublicStorefront extends Storefront {
  /** Latest update across the storefront and its products. Used to bust link-preview caches. */
  contentUpdatedAt: string
  products: Product[]
}

export interface DailyViews {
  /** Calendar day in Lagos, formatted YYYY-MM-DD. */
  date: string
  views: number
}

export interface ProductTap {
  productId: string
  productName: string
  taps: number
}

export interface Analytics {
  totalViews: number
  totalTaps: number
  viewsLast7Days: DailyViews[]
  tapsByProduct: ProductTap[]
}

export type EventType = 'storefront_view' | 'product_view' | 'whatsapp_tap'

export interface ChatThreadSummary {
  id: string
  storefrontId: string
  customerId: string
  productId: string | null
  productName: string | null
  status: 'open' | 'closed'
  lastMessageAt: string
  lastMessageSenderId: string | null
  customerEmail: string | null
  unread: boolean
  storefront: Pick<Storefront, 'name' | 'slug' | 'logoPath' | 'accent'>
}

export interface ChatMessage {
  id: number
  threadId: string
  senderId: string
  body: string
  createdAt: string
}
