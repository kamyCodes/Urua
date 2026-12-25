export const SITE_NAME = 'Urua'
export const SITE_TAGLINE = 'Your shop. One link.'
export const SITE_DESCRIPTION =
  'Urua gives small vendors in Nigeria one shareable storefront link for WhatsApp. Add your products once, share the link everywhere, and chat with customers on WhatsApp.'

export const PRODUCTION_SITE_URL = 'https://uruua.vercel.app'

function cleanUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(trimmed)) return `https://${trimmed}`
  return trimmed
}

/**
 * Canonical origin for links, Open Graph images and auth redirects.
 * Priority: explicit env → current browser origin → Vercel's stable URL → localhost.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit && explicit.trim()) return cleanUrl(explicit)

  if (typeof window !== 'undefined') return window.location.origin

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`

  if (process.env.NODE_ENV === 'production') return PRODUCTION_SITE_URL

  return 'http://localhost:3000'
}

export function storefrontPath(slug: string): string {
  return `/s/${slug}`
}

export function productPath(slug: string, productId: string): string {
  return `/s/${slug}/p/${productId}`
}

export function storefrontUrl(slug: string): string {
  return `${getSiteUrl()}${storefrontPath(slug)}`
}
