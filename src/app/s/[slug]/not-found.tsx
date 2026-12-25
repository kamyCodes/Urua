import type { Metadata } from 'next'
import Link from 'next/link'
import { Wordmark } from '@/components/Wordmark'

export const metadata: Metadata = {
  title: 'Shop not found',
  description: 'This Urua storefront could not be found.',
  robots: { index: false, follow: false },
}

export default function StorefrontNotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Wordmark href="/" />
      <p className="eyebrow mt-10 text-muted">404</p>
      <h1 className="display mt-3 text-[2.4rem] sm:text-[3rem]">We couldn&apos;t find that shop.</h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
        The link may be wrong, or the shop may have moved. Ask the vendor for their newest Urua link.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2.5">
        <Link href="/" className="btn btn-primary">
          Go to Urua
        </Link>
        <Link href="/signup" className="btn btn-outline">
          Open your own shop
        </Link>
      </div>
    </main>
  )
}
