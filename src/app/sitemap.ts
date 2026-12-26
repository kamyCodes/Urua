import type { MetadataRoute } from 'next'
import { getPublicSitemapEntries } from '@/lib/data/storefronts'
import { getSiteUrl } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getPublicSitemapEntries()
  const siteUrl = getSiteUrl()

  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${siteUrl}/marketplace`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...entries.flatMap((entry) => [
      {
        url: `${siteUrl}/s/${entry.slug}`,
        lastModified: new Date(entry.updatedAt),
        changeFrequency: 'daily' as const,
        priority: 0.8,
      },
      ...entry.productIds.map((productId) => ({
        url: `${siteUrl}/s/${entry.slug}/p/${productId}`,
        lastModified: new Date(entry.updatedAt),
        changeFrequency: 'daily' as const,
        priority: 0.6,
      })),
    ]),
  ]
}
