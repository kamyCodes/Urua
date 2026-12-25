export { cn } from 'cn'

/** Only allow same-site relative redirect targets such as "/dashboard". */
export function safeNextPath(value: string | null | undefined, fallback = '/dashboard'): string {
  if (!value) return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  return value
}

/** First message from a Zod field error list, for compact inline errors. */
export function firstError(errors: string[] | undefined): string | undefined {
  return errors && errors.length > 0 ? errors[0] : undefined
}
