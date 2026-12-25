import { z } from 'zod'

/** Shape returned by the get_storefront_analytics RPC. */
export const analyticsRowSchema = z.object({
  total_views: z.number().int().nonnegative(),
  total_taps: z.number().int().nonnegative(),
  views_last_7_days: z.array(
    z.object({
      date: z.string(),
      views: z.number().int().nonnegative(),
    }),
  ),
  taps_by_product: z.array(
    z.object({
      product_id: z.string(),
      product_name: z.string(),
      taps: z.number().int().nonnegative(),
    }),
  ),
})
