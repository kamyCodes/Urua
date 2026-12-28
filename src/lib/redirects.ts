const ALLOWED_REDIRECT_PATHS = [
  '/marketplace',
  '/messages',
  '/onboarding',
  '/draft-store',
  '/dashboard',
  '/settings',
  '/s',
] as const

export function isAllowedRedirectPath(value: string): boolean {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return false
  return ALLOWED_REDIRECT_PATHS.some((allowed) =>
    value === allowed || value.startsWith(`${allowed}/`) || value.startsWith(`${allowed}?`),
  )
}

export function allowlistedNextPath(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback
  return isAllowedRedirectPath(value) ? value : fallback
}
