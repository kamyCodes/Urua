'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { Wordmark } from '@/components/Wordmark'

/** Friendly boundary for unexpected errors in the app. Never shows raw error details to visitors. */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[app] page error:', error.message)
  }, [error])

  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <Wordmark />
      <p className="eyebrow mt-10 text-muted">A small hiccup</p>
      <h1 className="display mt-3 max-w-xl text-balance text-[2.3rem] sm:text-[3rem]">
        Something went wrong on our side.
      </h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
        Your work is safe. Try again, or go back home if it keeps happening.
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
