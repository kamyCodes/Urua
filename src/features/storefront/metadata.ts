import type { Metadata } from 'next'
import { getSiteUrl } from '@/lib/site'
import type { PublicStorefront } from '@/lib/types'

/**
 * Absolute URL of the generated preview image. The `v` parameter changes when the
 * shop or any product changes, so WhatsApp and CDNs fetch a fresh image instead of
 * showing an old cover after a vendor edits their shop.
 */
export function storefrontPreviewImageUrl(shop: Pick<PublicStorefront, 'slug' | 'contentUpdatedAt'>): string {
  const version = Date.parse(shop.contentUpdatedAt) || 0
  return `${getSiteUrl()}/s/${shop.slug}/opengraph-image?v=${version}`
}

export function productPreviewImageUrl(
  shop: Pick<PublicStorefront, 'slug' | 'contentUpdatedAt'>,
  productId: string,
): string {
  const version = Date.parse(shop.contentUpdatedAt) || 0
  return `${getSiteUrl()}/s/${shop.slug}/p/${productId}/opengraph-image?v=${version}`
}

/** Server-rendered Open Graph + Twitter tags for the storefront link. */
export function buildStorefrontMetadata(shop: PublicStorefront): Metadata {
  const siteUrl = getSiteUrl()
  const pageUrl = `${siteUrl}/s/${shop.slug}`
  const imageUrl = storefrontPreviewImageUrl(shop)
  const description = shop.bio || `Browse ${shop.name} and chat on WhatsApp.`

  return {
    title: `${shop.name} — Shop on WhatsApp`,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title: shop.name,
      description,
      url: pageUrl,
      siteName: 'Urua',
      locale: 'en_NG',
      type: 'website',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${shop.name} on Urua`,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: shop.name,
      description,
      images: [imageUrl],
    },
  }
}

/** Preview metadata for a product page. It reuses the generated shop preview image. */
export function buildProductMetadata(
  shop: PublicStorefront,
  productId: string,
  productName: string,
  productDescription: string,
): Metadata {
  const siteUrl = getSiteUrl()
  const pageUrl = `${siteUrl}/s/${shop.slug}/p/${productId}`
  const imageUrl = productPreviewImageUrl(shop, productId)
  const description = productDescription || `Ask about ${productName} on WhatsApp from ${shop.name}.`
  const title = `${productName} — ${shop.name}`

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: 'Urua',
      locale: 'en_NG',
      type: 'website',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${shop.name} on Urua`,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  }
}
