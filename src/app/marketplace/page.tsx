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
  filters: Pick<MarketplaceFilters, 'search' | 'category' | 'location' | 'sort'>,
  view: MarketplaceView,
  page: number,
): string {
  const params = new URLSearchParams()
  if (filters.search) params.set('q', filters.search)
  if (filters.category) params.set('category', filters.category)
  if (filters.location) params.set('location', filters.location)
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
      location: firstValue(params.location).trim().slice(0, 100),
      sort,
      page: parsePage(firstValue(params.page)),
    },
  }
}

export default async function MarketplacePage({ searchParams }: MarketplacePageProps) {
  const { view, filters } = normalizeFilters(await searchParams)
  const configured = isSupabaseConfigured()
  const productResults =
    configured && view === 'products' ? await searchMarketplaceProducts(filters) : null
  const shopResults = configured && view === 'shops' ? await searchMarketplaceShops(filters) : null
  const hasMore = view === 'products' ? productResults?.hasMore ?? false : shopResults?.hasMore ?? false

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
    <div className="min-h-dvh bg-paper text-ink" style={accentCssVars('ink')}>
      <ShopTopBar />

      <main id="main" className="mx-auto min-h-[70dvh] max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-14">
        <p className="eyebrow text-muted">Urua marketplace</p>
        <h1 className="display mt-2 text-[2.35rem] sm:text-[3.25rem]">Find something made for you.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Browse products from independent shops across Nigeria. Message a seller to confirm availability, payment,
          and delivery.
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

        <form
          action="/marketplace"
          method="get"
          className="mt-5 grid gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
        >
          <input type="hidden" name="view" value={view} />
          <div>
            <label htmlFor="marketplace-search" className="field-label">
              Search
            </label>
            <div className="relative">
              <Search aria-hidden="true" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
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
              <MapPin aria-hidden="true" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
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
        </form>

        {!configured ? (
          <div role="status" className="mt-8 rounded-2xl border border-dashed border-line-strong p-8 text-center">
            <h2 className="text-lg font-semibold">Marketplace is temporarily unavailable</h2>
            <p className="mt-2 text-sm text-muted">Please try again later.</p>
          </div>
        ) : view === 'products' ? (
          <section aria-label="Marketplace products" className="mt-8">
            {productResults && productResults.items.length > 0 ? (
              <ul className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">
                {productResults.items.map(({ product, shop }, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    slug={shop.slug}
                    shopName={shop.name}
                    showMarketplaceDetails
                    priority={filters.page === 1 && index < 2}
                  />
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl border border-dashed border-line-strong p-8 text-center">
                <h2 className="text-lg font-semibold">No products found</h2>
                <p className="mt-2 text-sm text-muted">Try a different search, category, or location.</p>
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
                <h2 className="text-lg font-semibold">No shops found</h2>
                <p className="mt-2 text-sm text-muted">Try a different search, category, or location.</p>
              </div>
            )}
          </section>
        )}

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

      <ShopFooter />
    </div>
  )
}
