import { z } from 'zod'
import { MARKETPLACE_CATEGORY_VALUES } from '@/lib/marketplace'

export const PRODUCT_NAME_MAX = 80
export const PRODUCT_DESCRIPTION_MAX = 280
export const PRODUCT_IMAGES_MIN = 1
export const PRODUCT_IMAGES_MAX = 6
export const PRODUCT_PRICE_MAX = 99_999_999

/** Accepts "12,500" or "12500" and returns a whole naira integer. */
const priceSchema = z.preprocess(
  (value) => {
    if (typeof value === 'string') {
      const cleaned = value.replace(/[^\d]/g, '')
      return cleaned === '' ? undefined : Number(cleaned)
    }
    return value
  },
  z
    .number({
      required_error: 'Enter a price.',
      invalid_type_error: 'Enter a price in whole naira, like 12500.',
    })
    .int('Use whole naira only, with no kobo.')
    .min(1, 'Enter a price of ₦1 or more.')
    .max(PRODUCT_PRICE_MAX, 'The highest price is ₦99,999,999.'),
)

/** Client-editable fields. Shared by the browser form and the server action. */
export const productFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the product a name.')
    .max(PRODUCT_NAME_MAX, `Keep the name to ${PRODUCT_NAME_MAX} characters or fewer.`),
  price: priceSchema,
  description: z
    .string()
    .trim()
    .max(PRODUCT_DESCRIPTION_MAX, `Keep the description to ${PRODUCT_DESCRIPTION_MAX} characters or fewer.`),
  category: z.enum(MARKETPLACE_CATEGORY_VALUES, {
    errorMap: () => ({ message: 'Choose a product category.' }),
  }),
  inStock: z.boolean(),
})

export const productImageInputSchema = z.object({
  pathSm: z.string().min(1).max(300),
  pathMd: z.string().min(1).max(300),
  pathLg: z.string().min(1).max(300),
  width: z.number().int().min(1).max(10000),
  height: z.number().int().min(1).max(10000),
})

export const productSaveSchema = productFieldsSchema.extend({
  productId: z.string().uuid().nullable(),
  images: z
    .array(productImageInputSchema)
    .min(PRODUCT_IMAGES_MIN, 'Add at least one photo.')
    .max(PRODUCT_IMAGES_MAX, `Add up to ${PRODUCT_IMAGES_MAX} photos.`),
})

export type ProductFieldsInput = z.input<typeof productFieldsSchema>
export type ProductFields = z.output<typeof productFieldsSchema>
export type ProductImageInput = z.infer<typeof productImageInputSchema>
export type ProductSaveInput = z.input<typeof productSaveSchema>
