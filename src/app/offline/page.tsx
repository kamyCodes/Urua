import type { Metadata } from 'next'
import { ReloadButton } from '@/components/ReloadButton'
import { Wordmark } from '@/components/Wordmark'

export const metadata: Metadata = {
  title: 'You are offline',
  description: 'Reconnect to continue browsing Urua.',
  robots: { index: false, follow: false },
}

export default function OfflinePage() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Wordmark href="/" />
      <div className="mt-10 flex h-20 w-20 items-center justify-center rounded-full bg-ink text-lime">
        <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 8.82a15 15 0 0 1 20 0" />
          <path d="M5 12.86a10 10 0 0 1 14 0" />
          <path d="M8.5 16.43a5 5 0 0 1 7 0" />
          <circle cx="12" cy="20" r="1" fill="currentColor" />
          <path d="M3 3l18 18" />
        </svg>
      </div>
      <h1 className="display mt-7 text-3xl sm:text-4xl">You&rsquo;re offline.</h1>
      <p className="mt-3 max-w-sm text-base leading-relaxed text-muted">
        Check your connection, then try again. Pages you opened before may still be available.
      </p>
      <div className="mt-7">
        <ReloadButton />
      </div>
    </main>
  )
}
