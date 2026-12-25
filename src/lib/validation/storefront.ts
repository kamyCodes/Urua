import { z } from 'zod'
import { ACCENT_KEYS } from '@/lib/palette'
import { normalizeNigerianPhone } from '@/lib/phone'
import { RESERVED_SLUGS, SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from '@/lib/slug'

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(SLUG_MIN, `Use at least ${SLUG_MIN} characters for your link.`)
  .max(SLUG_MAX, `Keep your link to ${SLUG_MAX} characters or fewer.`)
  .regex(SLUG_PATTERN, 'Use lowercase letters, numbers and single hyphens only.')
  .refine((value) => !RESERVED_SLUGS.has(value), 'That link is reserved. Pick another one.')

export const whatsappSchema = z
  .string()
  .trim()
  .min(1, 'Enter your WhatsApp number.')
  .superRefine((value, ctx) => {
    if (!normalizeNigerianPhone(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a Nigerian mobile number, like 0803 123 4567.',
      })
    }
  })
  .transform((value) => normalizeNigerianPhone(value) as string)

/** Fields a vendor edits. The raw WhatsApp value is accepted and normalised. */
export const storefrontFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters for your shop name.')
    .max(60, 'Keep your shop name to 60 characters or fewer.'),
  slug: slugSchema,
  bio: z
    .string()
    .trim()
    .min(12, 'Tell customers what you sell in a few words (at least 12 characters).')
    .max(160, 'Keep your bio to 160 characters or fewer.'),
  serviceArea: z.string().trim().max(100, 'Keep your service area under 100 characters.'),
  deliveryInfo: z.string().trim().max(280, 'Keep delivery details under 280 characters.'),
  publicContactEmail: z.union([z.literal(''), z.string().trim().email('Enter a valid business email.')]),
  whatsapp: whatsappSchema,
  accent: z.enum(ACCENT_KEYS),
})

/** Server payload after the logo has been uploaded and compressed in the browser. */
export const storefrontSaveSchema = storefrontFieldsSchema.extend({
  logoPath: z.string().trim().min(1).max(300).nullable().optional(),
})

export const checkSlugSchema = z.object({ slug: slugSchema })

export type StorefrontFieldsInput = z.input<typeof storefrontFieldsSchema>
export type StorefrontSaveInput = z.input<typeof storefrontSaveSchema>
