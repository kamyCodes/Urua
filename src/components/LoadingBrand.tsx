import { cn } from '@/lib/utils'

function MorphingMark() {
  return (
    <svg className="loading-morph" viewBox="0 0 88 88" fill="none" aria-hidden="true">
      <path className="loading-morph__main" d="M44 12 L16 32 L24 42 L24 64 L64 64 L72 32 Z" />
      <path className="loading-morph__detail" d="M34 64 L34 48 L54 48 L54 64 L34 64 L34 64 Z" />
      <circle className="loading-morph__dot" cx="70" cy="70" r="7" />
    </svg>
  )
}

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
      className={cn('loading-brand', className)}
    >
      <p className="loading-brand__eyebrow">While you are waiting…</p>
      <div className="loading-brand__morph-stage">
        <MorphingMark />
        <p className="loading-brand__morph-label loading-brand__morph-label--shops">Shops</p>
        <p className="loading-brand__morph-label loading-brand__morph-label--products">Products</p>
        <p className="loading-brand__morph-label loading-brand__morph-label--chat">Conversations</p>
        <p className="loading-brand__morph-logo">urua<span aria-hidden="true" /></p>
      </div>
      <p className="loading-brand__message">{message}</p>
      <div className="loading-brand__track" aria-hidden="true"><span /></div>
      <div className="loading-brand__footer">
        <span className="loading-brand__wordmark">urua<span aria-hidden="true" className="loading-brand__dot" /></span>
        <span>Your shop. One link.</span>
      </div>
    </div>
  )
}
