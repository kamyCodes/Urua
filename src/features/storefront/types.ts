export interface StorefrontFieldErrors {
  name?: string
  slug?: string
  bio?: string
  serviceArea?: string
  deliveryInfo?: string
  publicContactEmail?: string
  whatsapp?: string
  accent?: string
  logo?: string
}

export interface SaveStorefrontResult {
  ok: boolean
  error?: string
  fieldErrors?: StorefrontFieldErrors
  slug?: string
}

export interface CheckSlugResult {
  available: boolean
  message?: string
}
