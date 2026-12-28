import type { Metadata } from 'next'
import { MarketplaceExperience } from '@/features/marketplace/components/MarketplaceExperience'
import { CustomerShell } from '@/features/customer/components/CustomerShell'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import {
  searchMarketplaceProducts,
  searchMarketplaceShops,
  type MarketplaceFilters,
  type ProductMarketplaceSort,
  type ShopMarketplaceSort,
} from '@/lib/data/marketplace'
import { isMarketplaceCategory } from '@/lib/marketplace'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export const metadata: Metadata = {
  title: 'Marketplace | Urua',
  description: 'Discover independent Nigerian shops and products on Urua.',
  alternates: { canonical: '/marketplace' },
  openGraph: {
    title: 'Marketplace | Urua',
    description: 'Discover independent Nigerian shops and products on Urua.',
    url: '/marketplace',
    type: 'website',
  },
}

type MarketplaceView = 'products' | 'shops'

interface MarketplacePageProps {
  searchParams: Promise<{
    q?: string | string[]
    category?: string | string[]
    location?: string | string[]
    sort?: string | string[]
    view?: string | string[]
    page?: string | string[]
  }>
}

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? ''
}

function parsePage(value: string): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, 1000) : 1
}

export default async function MarketplacePage({ searchParams }: MarketplacePageProps) {
  const params = await searchParams
  const view: MarketplaceView = firstValue(params.view) === 'shops' ? 'shops' : 'products'
  const categoryValue = firstValue(params.category)
  const category = isMarketplaceCategory(categoryValue) ? categoryValue : null
  const locationValue = firstValue(params.location).trim().slice(0, 100)
  const allAreas = params.location !== undefined && (!locationValue || locationValue === '*')
  const sortValue = firstValue(params.sort)
  const sort: ProductMarketplaceSort | ShopMarketplaceSort =
    view === 'shops'
      ? sortValue === 'name' || sortValue === 'products'
        ? sortValue
        : 'newest'
      : sortValue === 'price-asc' || sortValue === 'price-desc' || sortValue === 'name'
        ? sortValue
        : 'newest'

  const filters: MarketplaceFilters = {
    search: firstValue(params.q).trim().slice(0, 100),
    category,
    location: locationValue === '*' ? '' : locationValue,
    allAreas,
    sort,
    page: parsePage(firstValue(params.page)),
  }

  const user = await getCurrentUser()
  let isCustomer = false
  let preferredArea = ''
  if (user && user.user_metadata?.account_type !== 'vendor' && !(await getStorefrontForOwner(user.id))) {
    isCustomer = true
    const area = user.user_metadata?.preferred_area
    preferredArea = typeof area === 'string' ? area.trim().slice(0, 100) : ''
  }
  if (isCustomer && params.location === undefined && preferredArea) {
    filters.location = preferredArea
  }

  const configured = isSupabaseConfigured()
  const [productResults, shopResults] = await Promise.all([
    configured && view === 'products'
      ? searchMarketplaceProducts(filters)
      : Promise.resolve({ items: [], hasMore: false }),
    configured && view === 'shops'
      ? searchMarketplaceShops(filters)
      : Promise.resolve({ items: [], hasMore: false }),
  ])

  const urlParams = new URLSearchParams()
  if (filters.search) urlParams.set('q', filters.search)
  if (filters.category) urlParams.set('category', filters.category)
  if (allAreas) urlParams.set('location', '*')
  else if (filters.location) urlParams.set('location', filters.location)
  if (filters.sort !== 'newest') urlParams.set('sort', filters.sort)
  if (view !== 'products') urlParams.set('view', view)
  const baseQuery = urlParams.toString()
  const baseHref = baseQuery ? `/marketplace?${baseQuery}` : '/marketplace'

  const experience = (
    <MarketplaceExperience
      products={configured ? productResults.items : []}
      shops={configured ? shopResults.items : []}
      search={filters.search}
      location={allAreas ? '*' : filters.location}
      sort={sort as ProductMarketplaceSort}
      page={filters.page}
      hasMore={view === 'products' ? productResults.hasMore : shopResults.hasMore}
      preferredArea={preferredArea}
      baseHref={baseHref}
      initialView={view}
      demoMode={!configured || (productResults.items.length === 0 && shopResults.items.length === 0)}
      showLogout={isCustomer}
    />
  )

  if (isCustomer) {
    return (
      <CustomerShell hideHeader unreadCount={undefined}>
        {experience}
      </CustomerShell>
    )
  }

  return experience
}
