import type { Metadata } from 'next'
import { Compass, ShoppingBag, Store } from 'lucide-react'
import Link from 'next/link'
import { Wordmark } from '@/components/Wordmark'

export const metadata: Metadata = {
  title: 'Get started',
  robots: { index: false, follow: false },
}

export default function GetStartedPage() {
  return (
    <main id="main" className="min-h-dvh bg-paper px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Wordmark href="/" />
        <p className="eyebrow mt-10 text-muted">Get started</p>
        <h1 className="display mt-3 max-w-2xl text-[2.5rem] sm:text-[3.25rem]">
          What are you trying to do?
        </h1>

        <div className="mt-8 grid gap-4">
          <Link
            href="/marketplace"
            className="card group flex items-center gap-4 p-5 transition-transform hover:-translate-y-0.5 sm:p-6"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <ShoppingBag aria-hidden="true" size={21} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">Buy something</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Preview the marketplace and search real listings without creating an account.
              </p>
            </div>
            <span aria-hidden="true" className="text-2xl text-muted transition-transform group-hover:translate-x-1">→</span>
          </Link>

          <Link
            href="/draft-store"
            className="card group flex items-center gap-4 p-5 transition-transform hover:-translate-y-0.5 sm:p-6"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-lime/35 text-ink">
              <Store aria-hidden="true" size={21} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">Open my first store</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Build a store name, logo and first product in a live preview before signup.
              </p>
            </div>
            <span aria-hidden="true" className="text-2xl text-muted transition-transform group-hover:translate-x-1">→</span>
          </Link>

          <Link
            href="/draft-store?goal=growth"
            className="card group flex items-center gap-4 p-5 transition-transform hover:-translate-y-0.5 sm:p-6"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-lime">
              <Compass aria-hidden="true" size={21} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">Get more sales for my business</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Add the business and first products, then get a shareable storefront.
              </p>
            </div>
            <span aria-hidden="true" className="text-2xl text-muted transition-transform group-hover:translate-x-1">→</span>
          </Link>
        </div>

        <p className="mt-8 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-ink underline underline-offset-4">Log in</Link>
        </p>
      </div>
    </main>
  )
}
