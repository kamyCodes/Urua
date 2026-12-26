import Link from 'next/link'

/** Slim brand strip at the top of every public storefront page. */
export function ShopTopBar() {
  return (
    <div className="border-b border-black/[0.06] bg-cream/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-2 sm:px-8">
        <Link
          href="/"
          aria-label="Urua home"
          className="inline-flex min-h-12 items-center gap-1 rounded-lg"
        >
          <span className="text-xl font-bold leading-none tracking-[-0.065em]">urua</span>
          <span aria-hidden="true" className="mb-0.5 h-1.5 w-1.5 rounded-full bg-[var(--shop-accent)]" />
        </Link>
        <Link
          href="/marketplace"
          className="inline-flex min-h-12 items-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink sm:text-[11px]"
        >
          Marketplace
        </Link>
      </div>
    </div>
  )
}

/** Small footer that turns happy customers into future vendors. */
export function ShopFooter({ slug }: { slug?: string }) {
  return (
    <footer className="border-t border-black/[0.07] bg-cream">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <p className="text-sm font-semibold tracking-[-0.02em]">
            Powered by urua<span className="text-[var(--shop-accent)]">.</span>
          </p>
          <p className="mt-0.5 text-xs text-muted">One link. Open long after your Status is gone.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {slug ? (
            <Link
              href={`/report?slug=${encodeURIComponent(slug)}`}
              className="inline-flex min-h-12 items-center text-xs font-medium text-muted underline underline-offset-4"
            >
              Report this shop
            </Link>
          ) : null}
          <Link
            href="/marketplace"
            className="inline-flex min-h-12 items-center text-xs font-medium text-muted underline underline-offset-4"
          >
            Marketplace
          </Link>
          <Link
            href="/policies"
            className="inline-flex min-h-12 items-center text-xs font-medium text-muted underline underline-offset-4"
          >
            Policies
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-12 items-center text-sm font-semibold underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
          >
            Open your own shop
          </Link>
        </div>
      </div>
    </footer>
  )
}
