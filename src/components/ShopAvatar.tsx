import { getAccent } from '@/lib/palette'
import { initialsFor } from '@/lib/format'
import { storagePublicUrl } from '@/lib/supabase/storage'
import { cn } from '@/lib/utils'

const SIZES = {
  sm: 'h-10 w-10 text-sm',
  md: 'h-14 w-14 text-lg',
  lg: 'h-[72px] w-[72px] text-2xl',
  xl: 'h-24 w-24 text-3xl',
} as const

interface ShopAvatarProps {
  name: string
  logoPath: string | null
  accent: string
  size?: keyof typeof SIZES
  className?: string
  priority?: boolean
}

/**
 * Circular shop logo with a monogram fallback. The shop name sits next to this
 * element in every layout, so the image is marked decorative to avoid repetition.
 */
export function ShopAvatar({ name, logoPath, accent, size = 'md', className, priority = false }: ShopAvatarProps) {
  const url = storagePublicUrl(logoPath)
  const palette = getAccent(accent)

  if (url) {
    return (
      <img
        src={url}
        alt=""
        width={96}
        height={96}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={cn('shrink-0 rounded-full border border-black/10 object-cover', SIZES[size], className)}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: palette.base, color: palette.onBase }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-[-0.03em]',
        SIZES[size],
        className,
      )}
    >
      {initialsFor(name)}
    </span>
  )
}
