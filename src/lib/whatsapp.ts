import { getSiteUrl } from '@/lib/site'
import { formatNaira } from '@/lib/format'

/** Build a wa.me chat link. `number` must be normalised digits, e.g. 2348031234567. */
export function buildWhatsAppUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

export function productEnquiryMessage(productName: string): string {
  return `Hi, I’m interested in the ${productName} from your storefront.`
}

export function shopEnquiryMessage(): string {
  return 'Hi, I’m interested in the items from your storefront.'
}

export function shopShareMessage(shopName: string, url: string): string {
  return `Check out ${shopName} on Urua: ${url}`
}

export function productShareMessage(productName: string, shopName: string, priceNaira: number, url: string): string {
  return `${productName} from ${shopName} — ${formatNaira(priceNaira)}. See details: ${url}`
}

export function shopShareUrl(slug: string): string {
  return `${getSiteUrl()}/s/${slug}`
}
