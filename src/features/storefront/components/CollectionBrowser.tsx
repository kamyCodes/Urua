'use client'

import { Search, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ProductCard } from '@/features/storefront/components/ProductCard'
import type { Product } from '@/lib/types'

type StockFilter = 'all' | 'in-stock' | 'sold-out'
type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc'

const SORT_LABELS: Record<SortKey, string> = {
  featured: 'Featured',
  newest: 'Newest',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
}

interface CollectionBrowserProps {
  products: Product[]
  slug: string
  shopName: string
}

/** Product grid with search, stock filter and sorting. All filtering is local; the list is already loaded. */
export function CollectionBrowser({ products, slug, shopName }: CollectionBrowserProps) {
  const [query, setQuery] = useState('')
  const [stock, setStock] = useState<StockFilter>('all')
  const [sort, setSort] = useState<SortKey>('featured')

  const inStockCount = products.filter((product) => product.inStock).length
  const soldOutCount = products.length - inStockCount
  const showStockFilter = inStockCount > 0 && soldOutCount > 0
  const showSearch = products.length > 4

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = products.filter((product) => {
      if (stock === 'in-stock' && !product.inStock) return false
      if (stock === 'sold-out' && product.inStock) return false
      if (!needle) return true
      return (
        product.name.toLowerCase().includes(needle) || product.description.toLowerCase().includes(needle)
      )
    })
    if (sort === 'featured') return filtered
    return [...filtered].sort((a, b) => {
      if (sort === 'price-asc') return a.priceNaira - b.priceNaira
      if (sort === 'price-desc') return b.priceNaira - a.priceNaira
      return Date.parse(b.createdAt) - Date.parse(a.createdAt)
    })
  }, [products, query, stock, sort])

  const isFiltered = query.trim() !== '' || stock !== 'all'

  function resetFilters() {
    setQuery('')
    setStock('all')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between">
        {showSearch ? (
          <InputGroup className="h-11 bg-background sm:max-w-xs">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${shopName}`}
              aria-label="Search this shop"
              className="text-base sm:text-sm"
            />
          </InputGroup>
        ) : (
          <p className="px-2 text-sm font-medium text-muted-foreground">Tap a piece to see more photos.</p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {showStockFilter ? (
            <ToggleGroup
              type="single"
              variant="outline"
              value={stock}
              onValueChange={(value) => value && setStock(value as StockFilter)}
              aria-label="Filter by availability"
            >
              <ToggleGroupItem value="all" className="h-11 px-3.5">
                All <span className="tabular-nums text-muted-foreground">{products.length}</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="in-stock" className="h-11 px-3.5">
                In stock <span className="tabular-nums text-muted-foreground">{inStockCount}</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="sold-out" className="h-11 px-3.5">
                Sold out <span className="tabular-nums text-muted-foreground">{soldOutCount}</span>
              </ToggleGroupItem>
            </ToggleGroup>
          ) : null}

          {products.length > 1 ? (
            <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
              <SelectTrigger aria-label="Sort products" className="h-11! min-w-44 bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {SORT_LABELS[key]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          ) : null}
        </div>
      </div>

      {isFiltered ? (
        <p aria-live="polite" className="text-sm text-muted-foreground">
          Showing {visible.length} of {products.length} {products.length === 1 ? 'piece' : 'pieces'}
        </p>
      ) : null}

      {visible.length > 0 ? (
        <ul className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">
          {visible.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              slug={slug}
              shopName={shopName}
              priority={!isFiltered && index < 2}
            />
          ))}
        </ul>
      ) : (
        <Empty className="rounded-3xl border border-dashed border-border bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Nothing matches that</EmptyTitle>
            <EmptyDescription>Try another word, or show every piece in the shop.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={resetFilters} className="h-11 rounded-full px-5">
              Clear filters
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </div>
  )
}
