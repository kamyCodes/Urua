'use client'

import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Package,
  Search,
  SlidersHorizontal,
  Verified,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { formatNaira } from '@/lib/format'
import { MARKETPLACE_CATEGORIES, marketplaceCategoryLabel } from '@/lib/marketplace'
import type {
  MarketplaceProduct,
  MarketplaceShop,
  ProductMarketplaceSort,
} from '@/lib/data/marketplace'
import { responsiveImage } from '@/lib/supabase/storage'
import { signOutAction } from '@/features/auth/actions'

interface MarketplaceExperienceProps {
  products: MarketplaceProduct[]
  shops: MarketplaceShop[]
  search: string
  location: string
  sort: ProductMarketplaceSort
  page: number
  hasMore: boolean
  preferredArea: string
  baseHref: string
  initialView: 'products' | 'shops'
  demoMode: boolean
  showLogout: boolean
}

const DEMO_PRODUCTS = [
  {
    id: 'demo-bag',
    name: 'Everyday Leather Tote',
    description: 'A roomy everyday tote for work, errands and weekend plans.',
    priceNaira: 38500,
    category: 'fashion-accessories',
    image: '/images/bag-800.webp',
    shopName: 'Aduke Accessories',
    shopSlug: 'aduke-accessories',
    area: 'Lagos',
  },
  {
    id: 'demo-earrings',
    name: 'Hand-finished Earrings',
    description: 'Lightweight statement earrings handmade in small batches.',
    priceNaira: 8500,
    category: 'fashion-accessories',
    image: '/images/earrings-800.webp',
    shopName: 'Studio Zuri',
    shopSlug: 'studio-zuri',
    area: 'Uyo',
  },
  {
    id: 'demo-sunglasses',
    name: 'Classic Sunglasses',
    description: 'Timeless everyday frames for outdoor shopping and weekend trips.',
    priceNaira: 12000,
    category: 'fashion-accessories',
    image: '/images/sunglasses-800.webp',
    shopName: 'Northline Eyewear',
    shopSlug: 'northline-eyewear',
    area: 'Abuja',
  },
] as const

const DEMO_SHOPS = [
  {
    id: 'demo-aduke',
    name: 'Aduke Accessories',
    slug: '',
    area: 'Lagos',
    description: 'Everyday bags and accessories made for practical, stylish use.',
  },
  {
    id: 'demo-zuri',
    name: 'Studio Zuri',
    slug: '',
    area: 'Uyo',
    description: 'Small-batch jewellery and accessories for local shoppers.',
  },
  {
    id: 'demo-northline',
    name: 'Northline Eyewear',
    slug: '',
    area: 'Abuja',
    description: 'Accessible eyewear and simple accessories for daily wear.',
  },
] as const

const HERO_SLIDES = [
  {
    eyebrow: 'Urua · Nigeria',
    title: 'A local market,',
    accent: 'always open.',
    copy: 'Find independent makers and neighbourhood shops. Browse their products, then message the seller directly.',
    image: '/images/vendor-960.webp',
    alt: 'Independent maker workspace',
  },
  {
    eyebrow: 'Fresh finds',
    title: 'Made locally.',
    accent: 'Chosen personally.',
    copy: 'Discover accessories, textiles, gifts and practical goods from independent Nigerian shops.',
    image: '/images/bag-800.webp',
    alt: 'Local bag and accessories',
  },
  {
    eyebrow: 'Talk directly',
    title: 'Ask before',
    accent: 'you order.',
    copy: 'Check availability, service area and delivery details with the shop before you buy.',
    image: '/images/earrings-800.webp',
    alt: 'Local accessories',
  },
] as const

export function MarketplaceExperience({
  products,
  shops,
  search,
  location,
  sort,
  page,
  hasMore,
  preferredArea,
  baseHref,
  initialView,
  demoMode,
  showLogout,
}: MarketplaceExperienceProps) {
  const [heroIndex, setHeroIndex] = useState(0)
  const [view, setView] = useState<'products' | 'shops'>(initialView)
  const [category, setCategory] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % HERO_SLIDES.length)
    }, 7000)
    return () => window.clearInterval(timer)
  }, [])

  const filteredProducts = useMemo(() => {
    const min = Number(minPrice)
    const max = Number(maxPrice)
    return products.filter((item) => {
      if (category && item.product.category !== category) return false
      if (minPrice && item.product.priceNaira < min) return false
      if (maxPrice && item.product.priceNaira > max) return false
      return true
    })
  }, [category, maxPrice, minPrice, products])

  const sortedProducts = useMemo(() => {
    const items = [...filteredProducts]
    if (sort === 'price-asc') return items.sort((a, b) => a.product.priceNaira - b.product.priceNaira)
    if (sort === 'price-desc') return items.sort((a, b) => b.product.priceNaira - a.product.priceNaira)
    if (sort === 'name') return items.sort((a, b) => a.product.name.localeCompare(b.product.name))
    return items
  }, [filteredProducts, sort])

  const demoProducts = useMemo(() => {
    const query = search.trim().toLowerCase()
    const min = Number(minPrice)
    const max = Number(maxPrice)
    return DEMO_PRODUCTS.filter((product) => {
      if (category && product.category !== category) return false
      if (minPrice && product.priceNaira < min) return false
      if (maxPrice && product.priceNaira > max) return false
      if (query) {
        const text = `${product.name} ${product.description} ${product.shopName} ${product.area}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      if (location && location !== '*' && product.area.toLowerCase() !== location.toLowerCase()) return false
      return true
    })
  }, [category, location, maxPrice, minPrice, search])

  const hero = HERO_SLIDES[heroIndex] ?? HERO_SLIDES[0]!

  const resetFilters = () => {
    setCategory('')
    setMinPrice('')
    setMaxPrice('')
  }

  const changeView = (nextView: 'products' | 'shops') => {
    if (view === nextView) return
    if ('startViewTransition' in document) {
      const documentWithViewTransition = document as Document & {
        startViewTransition: (callback: () => void) => { finished: Promise<void> }
      }
      documentWithViewTransition.startViewTransition(() => setView(nextView))
    } else {
      setView(nextView)
    }
  }

  const previousHero = () =>
    setHeroIndex((current) => (current - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
  const nextHero = () =>
    setHeroIndex((current) => (current + 1) % HERO_SLIDES.length)

  const areaLabel = location || preferredArea || 'Nigeria · All'

  return (
    <div className="marketplace-page min-h-dvh bg-[var(--market-surface)] text-[var(--color-ink)]">
      <header className="sticky top-0 z-40 border-b border-line bg-[var(--market-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[68px] max-w-7xl items-center gap-3 px-5 sm:px-8">
          <Link href="/marketplace" className="flex shrink-0 items-center text-[1.55rem] font-bold leading-none tracking-[-0.065em]">
            urua<span className="mb-0.5 h-1.5 w-1.5 rounded-full bg-[var(--market-accent)]" />
          </Link>
          <span className="hidden rounded-full border border-line bg-[var(--market-surface)] px-3 py-1 text-xs text-muted sm:inline-flex">
            Marketplace
          </span>

          <form action="/marketplace" method="get" className="ml-auto flex min-w-0 flex-1 max-w-xl items-center">
            <input type="hidden" name="view" value={view} />
            <input type="hidden" name="location" value={location === '*' ? '*' : location} />
            <label className="relative w-full">
              <span className="sr-only">Search products or shops</span>
              <Search aria-hidden="true" size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                name="q"
                type="search"
                defaultValue={search}
                placeholder="Search products or shops"
                className="field-input h-11 min-h-11 pl-10 pr-4"
              />
            </label>
          </form>

          <Link
            href={location ? `/marketplace?location=${encodeURIComponent(location)}` : '/marketplace?location=*'}
            className="hidden min-h-11 items-center gap-1.5 rounded-full border border-line px-3 text-sm text-muted lg:inline-flex"
          >
            <MapPin aria-hidden="true" size={16} />
            {areaLabel}
          </Link>
          <Link href="/onboarding" className="hidden min-h-11 shrink-0 items-center rounded-full bg-ink px-4 text-sm font-semibold text-cream md:inline-flex">
            Open your own shop
          </Link>
          {showLogout ? (
            <form action={signOutAction}>
              <button type="submit" className="min-h-11 shrink-0 rounded-full border border-line px-3 text-sm font-semibold">
                Log out
              </button>
            </form>
          ) : null}
        </div>
      </header>

      <main id="main" className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-6 sm:px-8">
        {demoMode ? (
          <aside
            role="note"
            className="flex flex-col gap-2 rounded-[20px] border border-line bg-[var(--market-surface)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-sm font-semibold">Demo marketplace preview</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                These are clearly labeled examples so you can preview the experience before the first real listings arrive.
              </p>
            </div>
            <span className="w-fit rounded-full border border-line px-3 py-1 text-xs font-semibold text-[var(--market-accent)]">
              Sample data
            </span>
          </aside>
        ) : null}

        <section aria-label="Featured marketplace collections" className="overflow-hidden rounded-[24px] border border-line bg-[var(--market-surface)] shadow-sm">
          <div key={heroIndex} data-premium-hero className="grid items-center lg:grid-cols-12">
            <div className="flex flex-col gap-4 p-6 lg:col-span-7 lg:p-10">
              <span className="w-fit rounded-full border border-line bg-[var(--market-surface)] px-3 py-1 text-xs font-semibold text-[var(--market-accent)]">
                {hero.eyebrow}
              </span>
              <h1 className="marketplace-heading max-w-2xl text-[2.35rem] font-semibold leading-[0.98] sm:text-[3.6rem]">
                {hero.title} <span className="text-[var(--market-accent)]">{hero.accent}</span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">{hero.copy}</p>
              <div className="flex flex-wrap gap-2">
                <Link href="#catalog" className="btn btn-primary">
                  Explore listings
                </Link>
                <button
                  type="button"
                  onClick={() => changeView('shops')}
                  className="btn btn-outline"
                >
                  Browse shops
                </button>
              </div>
            </div>
            <div className="h-64 overflow-hidden border-t border-line lg:col-span-5 lg:h-80 lg:border-l lg:border-t-0">
              <img
                src={hero.image}
                alt={hero.alt}
                className="h-full w-full object-cover"
                loading={heroIndex === 0 ? 'eager' : 'lazy'}
              />
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-line px-5 py-3 sm:px-6">
            <div className="flex items-center gap-2" aria-label="Hero slides">
              {HERO_SLIDES.map((slide, index) => (
                <button
                  key={slide.eyebrow}
                  type="button"
                  aria-label={`Show slide ${index + 1}`}
                  aria-current={heroIndex === index ? 'true' : undefined}
                  onClick={() => setHeroIndex(index)}
                  className={heroIndex === index ? 'h-2 w-7 rounded-full bg-[var(--market-accent)]' : 'h-2 w-2 rounded-full border border-line'}
                />
              ))}
              <span className="ml-2 text-xs tabular-nums text-muted">
                0{heroIndex + 1} / 0{HERO_SLIDES.length}
              </span>
            </div>
            <div className="flex gap-2">
              <button type="button" aria-label="Previous slide" onClick={previousHero} className="icon-btn h-9 w-9">
                <ChevronLeft aria-hidden="true" size={18} />
              </button>
              <button type="button" aria-label="Next slide" onClick={nextHero} className="icon-btn h-9 w-9">
                <ChevronRight aria-hidden="true" size={18} />
              </button>
            </div>
          </div>
        </section>

        <nav aria-label="Browse by category" className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${category ? 'border border-line bg-[var(--market-surface)]' : 'bg-ink text-cream'}`}
          >
            All listings
          </button>
          {MARKETPLACE_CATEGORIES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setCategory(item.value)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${category === item.value ? 'bg-ink text-cream' : 'border border-line bg-[var(--market-surface)] text-ink'}`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <section id="catalog" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="inline-flex rounded-full border border-line bg-[var(--market-surface)] p-1">
              <button
                type="button"
                onClick={() => changeView('products')}
                aria-current={view === 'products' ? 'page' : undefined}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${view === 'products' ? 'bg-[var(--market-surface)] shadow-sm' : 'text-muted'}`}
              >
                Products ({demoMode ? demoProducts.length : filteredProducts.length})
              </button>
              <button
                type="button"
                onClick={() => changeView('shops')}
                aria-current={view === 'shops' ? 'page' : undefined}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${view === 'shops' ? 'bg-[var(--market-surface)] shadow-sm' : 'text-muted'}`}
              >
                Shops ({demoMode ? DEMO_SHOPS.length : shops.length})
              </button>
            </div>
            <p className="text-sm text-muted">
              Showing {view === 'products' ? (demoMode ? demoProducts.length : filteredProducts.length) : (demoMode ? DEMO_SHOPS.length : shops.length)} {view}
            </p>
            {view === 'products' ? (
              <form action="/marketplace" method="get" className="ml-auto">
                {search ? <input type="hidden" name="q" value={search} /> : null}
                {location ? <input type="hidden" name="location" value={location} /> : null}
                {category ? <input type="hidden" name="category" value={category} /> : null}
                <select
                  name="sort"
                  defaultValue={sort}
                  onChange={(event) => event.currentTarget.form?.submit()}
                  className="field-input min-h-11 px-3 py-2"
                  aria-label="Sort listings"
                >
                  <option value="newest">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name">Name: A to Z</option>
                </select>
              </form>
            ) : null}
          </div>

          {view === 'products' ? (
            <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
              <aside className="rounded-[20px] border border-line bg-[var(--market-surface)] p-4">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal aria-hidden="true" size={17} />
                    <h2 className="text-sm font-semibold">Filters</h2>
                  </div>
                  <button type="button" onClick={resetFilters} className="text-sm font-semibold text-[var(--market-accent)]">
                    Reset
                  </button>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <p className="text-xs font-semibold text-muted">Category</p>
                  {MARKETPLACE_CATEGORIES.map((item) => (
                    <label key={item.value} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={category === item.value}
                        onChange={() => setCategory(category === item.value ? '' : item.value)}
                        className="size-4 accent-[var(--market-accent)]"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
                <div className="mt-4 border-t border-line pt-4">
                  <p className="text-xs font-semibold text-muted">Price range (₦)</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={minPrice}
                      onChange={(event) => setMinPrice(event.target.value)}
                      placeholder="Min"
                      className="field-input min-h-11"
                    />
                    <input
                      type="number"
                      value={maxPrice}
                      onChange={(event) => setMaxPrice(event.target.value)}
                      placeholder="Max"
                      className="field-input min-h-11"
                    />
                  </div>
                </div>
              </aside>

              <div className="min-w-0">
                {demoMode ? (
                  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {demoProducts.map((product) => (
                      <li key={product.id}>
                        <article className="flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-[var(--market-surface)]">
                          <div className="relative aspect-[4/3] overflow-hidden border-b border-line bg-paper">
                            <img
                              src={product.image}
                              alt={`${product.name} example listing`}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute left-3 top-3 rounded-full border border-line bg-[var(--market-surface)] px-2.5 py-1 text-xs">
                              Demo listing
                            </span>
                          </div>
                          <div className="flex flex-1 flex-col gap-2 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <h2 className="text-base font-semibold leading-tight">{product.name}</h2>
                              <span className="shrink-0 font-mono text-sm font-semibold text-[var(--market-accent)]">
                                {formatNaira(product.priceNaira)}
                              </span>
                            </div>
                            <p className="line-clamp-2 text-sm leading-relaxed text-muted">{product.description}</p>
                            <div className="mt-auto flex items-center gap-1.5 pt-1 text-xs font-semibold">
                              <span className="size-2 rounded-full bg-[var(--market-accent)]" aria-hidden="true" />
                              {product.shopName}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
                            <span className="truncate text-xs text-muted">{product.area} · Example shop</span>
                            <span className="rounded-full border border-line px-3 py-2 text-xs font-semibold text-muted">
                              Preview only
                            </span>
                          </div>
                        </article>
                      </li>
                    ))}
                  </ul>
                ) : sortedProducts.length > 0 ? (
                  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {sortedProducts.map(({ product, shop }, index) => {
                      const cover = product.images[0]
                      const image = cover ? responsiveImage(cover) : null
                      return (
                        <li key={product.id}>
                          <article className="flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-[var(--market-surface)]">
                            <Link href={`/s/${shop.slug}/p/${product.id}`} className="group relative block aspect-[4/3] overflow-hidden border-b border-line bg-paper">
                              {image ? (
                                <img
                                  src={image.sm}
                                  srcSet={image.srcSet}
                                  sizes="(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 90vw"
                                  alt={`${product.name} from ${shop.name}`}
                                  loading={index < 3 ? 'eager' : 'lazy'}
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center">
                                  <Package aria-hidden="true" size={28} className="text-muted" />
                                </div>
                              )}
                              <span className="absolute left-3 top-3 rounded-full border border-line bg-[var(--market-surface)] px-2.5 py-1 text-xs">
                                {marketplaceCategoryLabel(product.category)}
                              </span>
                              <span className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full border border-line bg-[var(--market-surface)]">
                                <Heart aria-hidden="true" size={17} />
                              </span>
                            </Link>
                            <div className="flex flex-1 flex-col gap-2 p-4">
                              <div className="flex items-start justify-between gap-3">
                                <h2 className="text-base font-semibold leading-tight">{product.name}</h2>
                                <span className="shrink-0 font-mono text-sm font-semibold text-[var(--market-accent)]">
                                  {formatNaira(product.priceNaira)}
                                </span>
                              </div>
                              {product.description ? (
                                <p className="line-clamp-2 text-sm leading-relaxed text-muted">{product.description}</p>
                              ) : null}
                              <div className="mt-auto flex items-center gap-1.5 pt-1 text-xs font-semibold">
                                <Verified aria-hidden="true" size={14} className="text-[var(--market-accent)]" />
                                {shop.name}
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
                              <span className="truncate text-xs text-muted">
                                {shop.serviceArea || 'Area shared by seller'}
                              </span>
                              <Link
                                href={`/messages/start?slug=${encodeURIComponent(shop.slug)}&product=${encodeURIComponent(product.id)}`}
                                className="shrink-0 rounded-full bg-ink px-3 py-2 text-xs font-semibold text-cream"
                              >
                                Message seller
                              </Link>
                            </div>
                          </article>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <div className="rounded-[20px] border border-dashed border-line-strong p-8 text-center">
                    <h2 className="text-lg font-semibold">No listings match these filters</h2>
                    <p className="mt-2 text-sm text-muted">Try resetting filters or changing your search.</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(demoMode ? DEMO_SHOPS : shops.map((shop) => ({
                id: shop.id,
                name: shop.name,
                area: shop.serviceArea,
                description: shop.bio,
                slug: shop.slug,
              }))).map((shop) => (
                <li key={shop.id}>
                  <article className="flex h-full flex-col justify-between gap-4 rounded-[20px] border border-line bg-[var(--market-surface)] p-5">
                    <div>
                      {demoMode ? (
                        <h2 className="text-lg font-semibold">{shop.name}</h2>
                      ) : (
                        <Link href={`/s/${shop.slug}`} className="text-lg font-semibold hover:underline">
                          {shop.name}
                        </Link>
                      )}
                      {shop.area ? (
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                          <MapPin aria-hidden="true" size={13} />
                          {shop.area}
                        </p>
                      ) : null}
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
                        {shop.description || 'Browse the collection and message the vendor directly.'}
                      </p>
                    </div>
                    {demoMode ? (
                      <span className="rounded-full border border-line px-4 py-2 text-center text-xs font-semibold text-muted">
                        Demo preview
                      </span>
                    ) : (
                      <Link
                        href={`/messages/start?slug=${encodeURIComponent(shop.slug)}`}
                        className="rounded-full border border-line px-4 py-2 text-center text-sm font-semibold"
                      >
                        Message shop
                      </Link>
                    )}
                  </article>
                </li>
              ))}
            </ul>
          )}

          {view === 'products' && (page > 1 || hasMore) ? (
            <nav className="flex items-center justify-between border-t border-line pt-4" aria-label="Catalog pagination">
              <span className="text-sm text-muted">Page {page}</span>
              <div className="flex gap-2">
                {page > 1 ? (
                      <Link
                        href={`${baseHref}${baseHref.includes('?') ? '&' : '?'}page=${page - 1}`}
                        className="btn btn-outline"
                      >
                    Previous
                  </Link>
                ) : null}
                {hasMore ? (
                      <Link
                        href={`${baseHref}${baseHref.includes('?') ? '&' : '?'}page=${page + 1}`}
                        className="btn btn-outline"
                      >
                    Next
                  </Link>
                ) : null}
              </div>
            </nav>
          ) : null}
        </section>

        {demoMode ? (
          <section className="border-t border-line pt-7">
            <div className="mb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Sample drops</p>
              <h2 className="marketplace-heading mt-1 text-2xl font-semibold">Featured local examples</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {demoProducts.slice(0, 2).map((product) => (
                <div
                  key={product.id}
                  className="grid overflow-hidden rounded-[20px] border border-line bg-[var(--market-surface)] sm:grid-cols-[180px_1fr]"
                >
                  <div className="h-44 overflow-hidden bg-paper sm:h-full">
                    <img src={product.image} alt={`${product.name} demo listing`} loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <div className="flex flex-col justify-between gap-3 p-4">
                    <div>
                      <p className="text-xs font-semibold text-[var(--market-accent)]">{product.shopName} · Demo</p>
                      <h3 className="mt-1 text-base font-semibold">{product.name}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{product.description}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-line pt-3">
                      <span className="font-mono text-sm font-semibold">{formatNaira(product.priceNaira)}</span>
                      <span className="text-xs font-semibold text-muted">Preview only</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : sortedProducts.length > 0 ? (
          <section className="border-t border-line pt-7">
            <div className="mb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Freshly listed</p>
              <h2 className="marketplace-heading mt-1 text-2xl font-semibold">Featured local drops</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {sortedProducts.slice(0, 2).map(({ product, shop }) => {
                const image = product.images[0] ? responsiveImage(product.images[0]) : null
                return (
                  <Link
                    key={product.id}
                    href={`/s/${shop.slug}/p/${product.id}`}
                    className="grid overflow-hidden rounded-[20px] border border-line bg-[var(--market-surface)] sm:grid-cols-[180px_1fr]"
                  >
                    <div className="h-44 overflow-hidden bg-paper sm:h-full">
                      {image ? (
                        <img src={image.sm} srcSet={image.srcSet} sizes="180px" alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="flex flex-col justify-between gap-3 p-4">
                      <div>
                        <p className="text-xs font-semibold text-[var(--market-accent)]">{shop.name}</p>
                        <h3 className="mt-1 text-base font-semibold">{product.name}</h3>
                        {product.description ? (
                          <p className="mt-1 line-clamp-2 text-sm text-muted">{product.description}</p>
                        ) : null}
                      </div>
                      <div className="flex items-center justify-between border-t border-line pt-3">
                        <span className="font-mono text-sm font-semibold">{formatNaira(product.priceNaira)}</span>
                        <span className="text-sm font-semibold text-[var(--market-accent)]">View listing →</span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        ) : null}
      </main>
      <footer className="mt-10 border-t border-line bg-[var(--market-surface)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-sm font-semibold">Powered by urua.</p>
            <p className="mt-1 text-xs text-muted">One link. Open long after your Status is gone.</p>
          </div>
          <nav aria-label="Marketplace footer" className="flex flex-wrap gap-5 text-sm">
            <Link href="/marketplace" className="underline underline-offset-4">Marketplace</Link>
            <Link href="/policies" className="underline underline-offset-4">Policies</Link>
            <Link href="/onboarding" className="font-semibold text-[var(--market-accent)] underline underline-offset-4">
              Open your own shop
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
