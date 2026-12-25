'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { Wordmark } from '@/components/Wordmark'

/** Friendly boundary for public storefront errors. Never exposes database details. */
export default function StorefrontError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[storefront] page error:', error.message)
  }, [error])

  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Wordmark href="/" />
      <p className="eyebrow mt-10 text-muted">A small hiccup</p>
      <h1 className="display mt-3 max-w-xl text-[2.3rem] sm:text-[3rem]">This shop took a little too long.</h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
        We couldn&apos;t load the storefront right now. Check your connection, then try again.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2.5">
        <button type="button" onClick={reset} className="btn btn-primary">
          Try again
        </button>
        <Link href="/" className="btn btn-outline">
          Go to Urua
        </Link>
      </div>
    </main>
  )
}
