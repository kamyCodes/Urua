import type { Metadata } from 'next'
import Link from 'next/link'
import { MapPin, Search } from 'lucide-react'
import { ShopFooter, ShopTopBar } from '@/features/storefront/components/ShopChrome'
import { MarketplaceShopCard } from '@/features/marketplace/components/MarketplaceShopCard'
import { ProductCard } from '@/features/storefront/components/ProductCard'
import {
  searchMarketplaceProducts,
  searchMarketplaceShops,
  type MarketplaceFilters,
  type ProductMarketplaceSort,
  type ShopMarketplaceSort,
} from '@/lib/data/marketplace'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { isMarketplaceCategory, MARKETPLACE_CATEGORIES } from '@/lib/marketplace'
import { accentCssVars } from '@/lib/palette'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { CustomerShell } from '@/features/customer/components/CustomerShell'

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
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, 1_000) : 1
}

function buildMarketplaceHref(
  filters: Pick<MarketplaceFilters, 'search' | 'category' | 'location' | 'sort' | 'allAreas'>,
  view: MarketplaceView,
  page: number,
): string {
  const params = new URLSearchParams()
  if (filters.search) params.set('q', filters.search)
  if (filters.category) params.set('category', filters.category)
  if (filters.allAreas) params.set('location', '*')
  else if (filters.location) params.set('location', filters.location)
  if (filters.sort !== 'newest') params.set('sort', filters.sort)
  if (view !== 'products') params.set('view', view)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? `/marketplace?${query}` : '/marketplace'
}

function normalizeFilters(
  params: Awaited<MarketplacePageProps['searchParams']>,
): { view: MarketplaceView; filters: MarketplaceFilters } {
  const view = firstValue(params.view) === 'shops' ? 'shops' : 'products'
  const categoryValue = firstValue(params.category)
  const validCategory = isMarketplaceCategory(categoryValue) ? categoryValue : null
  const sortValue = firstValue(params.sort)
  const locationValue = firstValue(params.location).trim().slice(0, 100)
  const sort: ProductMarketplaceSort | ShopMarketplaceSort =
    view === 'shops'
      ? sortValue === 'name' || sortValue === 'products'
        ? sortValue
        : 'newest'
      : sortValue === 'price-asc' || sortValue === 'price-desc' || sortValue === 'name'
        ? sortValue
        : 'newest'

  return {
    view,
    filters: {
      search: firstValue(params.q).trim().slice(0, 100),
      category: validCategory,
      location: locationValue === '*' ? '' : locationValue,
      allAreas: params.location !== undefined && locationValue.length === 0 || locationValue === '*',
      sort,
      page: parsePage(firstValue(params.page)),
    },
  }
}

function MarketplaceSearchForm({
  view,
  filters,
  isCustomer,
}: {
  view: MarketplaceView
  filters: MarketplaceFilters
  isCustomer: boolean
}) {
  const sortOptions =
    view === 'products'
      ? [
          ['newest', 'Newest'],
          ['price-asc', 'Price: low to high'],
          ['price-desc', 'Price: high to low'],
          ['name', 'Name: A to Z'],
        ]
      : [
          ['newest', 'Recently added'],
          ['name', 'Name: A to Z'],
          ['products', 'Most products'],
        ]

  return (
    <form
      action="/marketplace"
      method="get"
      className={`sticky z-20 -mx-5 grid grid-cols-1 gap-3 border-b border-line bg-[var(--market-surface)]/95 px-5 py-3 backdrop-blur-md sm:mx-0 sm:rounded-2xl sm:border sm:p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start ${
        isCustomer ? 'top-[68px]' : 'top-0'
      }`}
    >
      <input type="hidden" name="view" value={view} />
      <div className="lg:min-w-[22rem]">
        <label htmlFor="marketplace-search" className="field-label">
          Search
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            size={17}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            id="marketplace-search"
            type="search"
            name="q"
            defaultValue={filters.search}
            maxLength={100}
            placeholder="Products or shops"
            className="field-input pl-10"
          />
        </div>
      </div>
      <details className="relative min-w-0 lg:min-w-[13rem]">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center rounded-full border border-line-strong px-4 text-sm font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
          Category, area &amp; sort
        </summary>
        <div className="mt-3 grid gap-3 rounded-2xl bg-[var(--market-surface)] p-3 ring-1 ring-line sm:grid-cols-2 lg:absolute lg:right-0 lg:top-full lg:mt-2 lg:w-[min(56rem,calc(100vw-3rem))] lg:grid-cols-4 lg:items-end lg:p-4 lg:shadow-card">
          <div>
            <label htmlFor="marketplace-category" className="field-label">
              Category
            </label>
            <select id="marketplace-category" name="category" defaultValue={filters.category ?? ''} className="field-input">
              <option value="">All categories</option>
              {MARKETPLACE_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="marketplace-location" className="field-label">
              Location
            </label>
            <div className="relative">
              <MapPin
                aria-hidden="true"
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                id="marketplace-location"
                type="search"
                name="location"
                defaultValue={filters.location}
                maxLength={100}
                placeholder="e.g. Lagos"
                className="field-input pl-10"
              />
            </div>
          </div>
          <div>
            <label htmlFor="marketplace-sort" className="field-label">
              Sort by
            </label>
            <select id="marketplace-sort" name="sort" defaultValue={filters.sort} className="field-input">
              {sortOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
            <button type="submit" className="btn btn-primary w-full sm:w-auto">
              Apply filters
            </button>
            <Link href={`/marketplace${view === 'shops' ? '?view=shops' : ''}`} className="btn btn-outline">
              Reset
            </Link>
          </div>
        </div>
      </details>
    </form>
  )
}

export default async function MarketplacePage({ searchParams }: MarketplacePageProps) {
  const params = await searchParams
  const { view, filters } = normalizeFilters(params)
  const user = await getCurrentUser()
  let isCustomer = false
  let preferredArea = ''
  if (user && user.user_metadata?.account_type !== 'vendor' && !(await getStorefrontForOwner(user.id))) {
    isCustomer = true
    const area = user.user_metadata?.preferred_area
    preferredArea = typeof area === 'string' ? area.trim().slice(0, 100) : ''
  }
  const hasExplicitLocation = params.location !== undefined
  if (isCustomer && !hasExplicitLocation && preferredArea) filters.location = preferredArea
  const hasActiveFilters = Boolean(filters.search || filters.category || filters.location)
  const showDiscoverySections = isCustomer && view === 'products' && !filters.search && !filters.category && filters.page === 1
  const configured = isSupabaseConfigured()
  const [productResults, shopResults, featuredShops] = await Promise.all([
    configured && view === 'products' ? searchMarketplaceProducts(filters) : Promise.resolve(null),
    configured && view === 'shops' ? searchMarketplaceShops(filters) : Promise.resolve(null),
    configured && showDiscoverySections
      ? searchMarketplaceShops({ ...filters, search: '', category: null, sort: 'newest', page: 1 })
      : Promise.resolve(null),
  ])
  const hasMore = view === 'products' ? productResults?.hasMore ?? false : shopResults?.hasMore ?? false

  const content = (
    <div className="marketplace-market min-h-dvh" style={accentCssVars('ink')}>
      {!isCustomer ? <ShopTopBar /> : null}

      <main id="main" className="mx-auto min-h-[70dvh] max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-14">
        <MarketplaceSearchForm view={view} filters={filters} isCustomer={isCustomer} />
        <p className="eyebrow text-[var(--market-accent)]">Urua · Nigeria</p>
        <h1 className="marketplace-heading mt-2 max-w-3xl text-[2.6rem] font-semibold leading-[0.98] tracking-[-0.055em] sm:text-[4.25rem]">
          A local market, <span className="text-[var(--market-accent)]">always open.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Find independent makers and neighbourhood shops. Browse their products, then message the seller directly.
        </p>

        <nav aria-label="Marketplace results" className="mt-7 flex gap-2 border-b border-line">
          {(['products', 'shops'] as const).map((item) => (
            <Link
              key={item}
              href={buildMarketplaceHref(filters, item, 1)}
              aria-current={view === item ? 'page' : undefined}
              className={`inline-flex min-h-12 items-center border-b-2 px-3 text-sm font-semibold capitalize ${
                view === item ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {item}
            </Link>
          ))}
        </nav>

        {showDiscoverySections ? (
          <nav aria-label="Browse by category" className="mt-7">
            <div className="mb-3">
              <p className="eyebrow text-muted">Pick a lane</p>
              <h2 className="marketplace-heading mt-1 text-2xl font-semibold sm:text-3xl">Browse the stalls</h2>
            </div>
            <ul className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {MARKETPLACE_CATEGORIES.map((category) => (
                <li key={category.value} className="shrink-0 snap-start">
                  <Link
                    href={buildMarketplaceHref({ ...filters, category: category.value }, 'products', 1)}
                    className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream px-4 text-sm font-semibold transition-colors hover:border-[var(--market-accent)] hover:text-[var(--market-accent)]"
                  >
                    {category.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {!configured ? (
          <div role="status" className="mt-8 rounded-2xl border border-dashed border-line-strong p-8 text-center">
            <h2 className="text-lg font-semibold">Marketplace is temporarily unavailable</h2>
            <p className="mt-2 text-sm text-muted">Please try again later.</p>
          </div>
        ) : view === 'products' ? (
          <section aria-label="Marketplace products" className="mt-9">
            {showDiscoverySections ? (
              <div className="mb-5 flex items-end justify-between gap-3">
                <div>
                  <p className="eyebrow text-muted">Fresh from the market</p>
                  <h2 className="marketplace-heading mt-1 text-2xl font-semibold sm:text-3xl">New arrivals</h2>
                </div>
                <span className="pb-1 text-xs text-muted">{preferredArea ? `Near ${preferredArea}` : 'Recently added'}</span>
              </div>
            ) : null}
            {productResults && productResults.items.length > 0 ? (
              <ul className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">
                {productResults.items.map(({ product, shop }, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    slug={shop.slug}
                    shopName={shop.name}
                    serviceArea={shop.serviceArea}
                    showMarketplaceDetails
                    priority={filters.page === 1 && index < 2}
                  />
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl border border-dashed border-line-strong p-8 text-center">
                <h2 className="text-lg font-semibold">
                  {hasActiveFilters ? 'No products match this search' : 'No products here yet'}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {hasActiveFilters
                    ? 'Try a different search, category, or area.'
                    : 'Check back soon as local shops add their collections.'}
                </p>
              </div>
            )}
          </section>
        ) : (
          <section aria-label="Marketplace shops" className="mt-8">
            {shopResults && shopResults.items.length > 0 ? (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shopResults.items.map((shop) => (
                  <MarketplaceShopCard key={shop.id} shop={shop} />
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl border border-dashed border-line-strong p-8 text-center">
                <h2 className="text-lg font-semibold">
                  {hasActiveFilters ? 'No shops match this search' : 'No shops here yet'}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {hasActiveFilters ? 'Try a different search, category, or area.' : 'Check back soon as new vendors join.'}
                </p>
              </div>
            )}
          </section>
        )}

        {showDiscoverySections && featuredShops && featuredShops.items.length > 0 ? (
          <section aria-label="Shops to visit" className="mt-12">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <p className="eyebrow text-muted">Meet the people behind the products</p>
                <h2 className="marketplace-heading mt-1 text-2xl font-semibold sm:text-3xl">Shops to visit</h2>
              </div>
              <Link href="/marketplace?view=shops" className="text-sm font-semibold underline underline-offset-4">
                All shops
              </Link>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featuredShops.items.slice(0, 6).map((shop) => (
                <MarketplaceShopCard key={shop.id} shop={shop} />
              ))}
            </ul>
          </section>
        ) : null}

        {configured ? (
          <nav aria-label="Marketplace pagination" className="mt-8 flex items-center justify-between">
            {filters.page > 1 ? (
              <Link
                href={buildMarketplaceHref(filters, view, filters.page - 1)}
                className="btn btn-outline"
                rel="prev"
              >
                Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-sm text-muted">Page {filters.page}</span>
            {hasMore ? (
              <Link
                href={buildMarketplaceHref(filters, view, filters.page + 1)}
                className="btn btn-outline"
                rel="next"
              >
                Next
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </main>

      {!isCustomer ? <ShopFooter /> : null}
    </div>
  )

  return isCustomer ? <CustomerShell>{content}</CustomerShell> : content
}
