import Link from 'next/link'
import { cn } from '@/lib/utils'

interface WordmarkProps {
  href?: string
  tone?: 'dark' | 'light'
  className?: string
}

/** Lowercase wordmark with a single dot. The dot is lime on dark and ink on light. */
export function Wordmark({ href = '/', tone = 'dark', className }: WordmarkProps) {
  return (
    <Link
      href={href}
      aria-label="Urua home"
      className={cn(
        'inline-flex min-h-12 items-center gap-1 rounded-lg focus-visible:outline-offset-4',
        tone === 'light' ? 'text-cream' : 'text-ink',
        className,
      )}
    >
      <span className="text-[1.65rem] font-bold leading-none tracking-[-0.065em]">urua</span>
      <span
        aria-hidden="true"
        className={cn('mb-0.5 h-1.5 w-1.5 rounded-full', tone === 'light' ? 'bg-lime' : 'bg-ink')}
      />
    </Link>
  )
}
