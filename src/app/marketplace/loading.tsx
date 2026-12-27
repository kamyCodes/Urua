import { LoadingBrand } from '@/components/LoadingBrand'

export default function MarketplaceLoading() {
  return (
    <div className="marketplace-market min-h-dvh" aria-busy="true">
      <main id="main" className="mx-auto max-w-6xl px-5 pb-16 pt-9 sm:px-8 sm:pt-14">
        <LoadingBrand message="Loading marketplace…" className="loading-brand--compact mb-7" />
        <p className="eyebrow text-muted">Urua · Nigeria</p>
        <h1 className="marketplace-heading mt-2 max-w-3xl text-[2.6rem] font-semibold sm:text-[4.25rem]">
          A local market, always open.
        </h1>
        <div className="sticky top-0 z-20 -mx-5 mt-7 border-y border-line bg-[var(--market-surface)]/95 px-5 py-3 backdrop-blur-md">
          <label htmlFor="marketplace-loading-search" className="field-label">Search the market</label>
          <input
            id="marketplace-loading-search"
            type="search"
            placeholder="Products or shops"
            className="field-input"
            disabled
          />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index}>
              <div className="skeleton aspect-[4/5] rounded-[20px]" />
              <div className="skeleton mt-3 h-4 w-3/4" />
              <div className="skeleton mt-2 h-3 w-1/2" />
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
