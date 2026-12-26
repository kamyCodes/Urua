import type { EventInput } from '@/lib/validation/events'

/**
 * Fire-and-forget event recording. Never blocks navigation or throws into the UI.
 * `dedupeKey` keeps view events to one per tab session so refreshes do not inflate counts.
 */
export function recordEvent(input: EventInput & { dedupeKey?: string }): void {
  if (typeof window === 'undefined') return

  if (input.dedupeKey) {
    try {
      const storageKey = `urua:event:${input.dedupeKey}`
      if (window.sessionStorage.getItem(storageKey) === '1') return
      window.sessionStorage.setItem(storageKey, '1')
    } catch {
      // Storage can be blocked in private mode. Recording still works without dedupe.
    }
  }

  try {
    void fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: input.type,
        slug: input.slug,
        productId: input.productId ?? null,
      }),
      keepalive: true,
      // Only the same-origin event endpoint needs the session to exclude shop owners' views.
      credentials: 'same-origin',
    }).catch(() => {
      // Analytics failures must never affect the shopping experience.
    })
  } catch {
    // Ignore network errors.
  }
}
