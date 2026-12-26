/*
 * Urua service worker.
 *
 * Design choices:
 * - Authenticated and personalized HTML is never cached, so account data cannot leak on a shared phone.
 * - Public storefront pages are network-first with a cached fallback, so visitors see fresh data.
 * - Hashed Next.js assets and public Supabase images are cache-first because their URLs change on update.
 * - Only GET requests are handled; server actions and event posts go straight to the network.
 */
const VERSION = 'urua-v2'
const SHELL_CACHE = `${VERSION}-shell`
const PAGE_CACHE = `${VERSION}-pages`
const IMAGE_CACHE = `${VERSION}-images`
const OFFLINE_URL = '/offline'
const MAX_PAGES = 20
const MAX_IMAGES = 60
const PRECACHE = [
  OFFLINE_URL,
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  if (keys.length > maxEntries) {
    await Promise.all(keys.slice(0, keys.length - maxEntries).map((key) => cache.delete(key)))
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response && response.ok) {
    const cache = await caches.open(cacheName)
    cache.put(request, response.clone())
  }
  return response
}

async function cacheFirstImage(request) {
  const cache = await caches.open(IMAGE_CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  // <img> requests to Supabase Storage are no-cors, so the response is opaque
  // (status 0). The URL already matched the public storage path, so it is safe to cache.
  if (response && (response.ok || response.type === 'opaque')) {
    await cache.put(request, response.clone())
    await trimCache(IMAGE_CACHE, MAX_IMAGES)
  }
  return response
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGE_CACHE)
  try {
    const response = await fetch(request)
    // Never store a redirected response under this URL. A signed-in visit to /login
    // can redirect to /dashboard, and that HTML must not be cached on a shared phone.
    if (response && response.ok && !response.redirected && response.type === 'basic') {
      await cache.put(request, response.clone())
      await trimCache(PAGE_CACHE, MAX_PAGES)
    }
    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached
    const offline = await caches.match(OFFLINE_URL)
    return offline || Response.error()
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }

  if (url.origin === self.location.origin) {
    // Never cache or intercept API, auth or vendor screens.
    if (
      url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/auth/') ||
      url.pathname.startsWith('/_next/')
    ) {
      if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/_next/image')) {
        event.respondWith(cacheFirst(request, SHELL_CACHE))
      }
      return
    }

    if (
      url.pathname.startsWith('/dashboard') ||
      url.pathname.startsWith('/onboarding') ||
      url.pathname.startsWith('/messages') ||
      url.pathname.startsWith('/settings') ||
      url.pathname === '/marketplace' ||
      url.pathname === '/login' ||
      url.pathname === '/signup'
    ) {
      // Show a friendly offline page instead of a browser error. Do not store the HTML.
      if (request.mode === 'navigate') {
        event.respondWith(
          fetch(request).catch(async () => {
            const offline = await caches.match(OFFLINE_URL)
            return offline || Response.error()
          }),
        )
      }
      return
    }

    if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
      event.respondWith(cacheFirst(request, SHELL_CACHE))
      return
    }

    if (request.mode === 'navigate') {
      event.respondWith(networkFirstPage(request))
      return
    }

    return
  }

  // Public storefront images from Supabase Storage. File names are unique per upload.
  if (url.hostname.endsWith('.supabase.co') && url.pathname.includes('/storage/v1/object/public/')) {
    event.respondWith(cacheFirstImage(request).catch(() => Response.error()))
  }
})
