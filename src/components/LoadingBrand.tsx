import { Spinner } from '@/components/Spinner'
import { Wordmark } from '@/components/Wordmark'
import { cn } from '@/lib/utils'

export function LoadingBrand({
  message,
  className,
}: {
  message: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-busy="true"
      className={cn('flex items-center justify-center gap-3', className)}
    >
      <Wordmark className="loading-wordmark" />
      <Spinner className="h-5 w-5 text-muted" />
      <span className="text-sm text-muted">{message}</span>
    </div>
  )
}
