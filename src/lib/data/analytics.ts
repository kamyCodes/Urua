import 'server-only'
import { addDays, lagosDateString } from '@/lib/format'
import { analyticsRowSchema } from '@/lib/validation/analytics'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { Analytics } from '@/lib/types'

/** Seven zeroed days ending today in Lagos, so the chart always has a full week. */
export function emptyAnalytics(): Analytics {
  const today = lagosDateString()
  const start = addDays(today, -6)
  return {
    totalViews: 0,
    totalTaps: 0,
    viewsLast7Days: Array.from({ length: 7 }, (_, index) => ({
      date: addDays(start, index),
      views: 0,
    })),
    tapsByProduct: [],
  }
}

/**
 * One RPC round trip returns totals, the seven-day series and taps per product.
 * The function is SECURITY INVOKER, so RLS limits every row to the vendor's own shop.
 */
export async function getStorefrontAnalytics(storefrontId: string): Promise<Analytics> {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.rpc('get_storefront_analytics', {
    p_storefront_id: storefrontId,
  })

  if (error) {
    console.error('[data:analytics] RPC failed:', error.message)
    throw new Error('Could not load your shop analytics.')
  }

  const parsed = analyticsRowSchema.safeParse(data)
  if (!parsed.success) {
    console.error('[data:analytics] unexpected response shape')
    return emptyAnalytics()
  }

  return {
    totalViews: parsed.data.total_views,
    totalTaps: parsed.data.total_taps,
    viewsLast7Days: parsed.data.views_last_7_days,
    tapsByProduct: parsed.data.taps_by_product.map((row) => ({
      productId: row.product_id,
      productName: row.product_name,
      taps: row.taps,
    })),
  }
}
