import type { Metadata } from 'next'
import Link from 'next/link'
import { Wordmark } from '@/components/Wordmark'

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The page you were looking for does not exist.',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <Wordmark />
      <p className="eyebrow mt-10 text-muted">404</p>
      <h1 className="display mt-3 max-w-xl text-balance text-[2.4rem] sm:text-[3rem]">
        This page has moved on.
      </h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
        The link may be wrong or the page may no longer exist. Head back home, or open your own shop in a few minutes.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2.5">
        <Link href="/" className="btn btn-primary">
          Go to Urua
        </Link>
        <Link href="/signup" className="btn btn-outline">
          Open your shop
        </Link>
      </div>
    </main>
  )
}
