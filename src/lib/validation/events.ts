import { z } from 'zod'
import { SLUG_PATTERN } from '@/lib/slug'

export const eventInputSchema = z
  .object({
    type: z.enum(['storefront_view', 'product_view', 'whatsapp_tap']),
    slug: z.string().regex(SLUG_PATTERN).max(32),
    productId: z.string().uuid().nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.type === 'product_view' && !value.productId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['productId'],
        message: 'productId is required for product views.',
      })
    }
  })

export type EventInput = z.infer<typeof eventInputSchema>
