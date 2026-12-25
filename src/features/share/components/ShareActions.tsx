'use client'

import { Check, Copy, Link2, Share2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { shopShareMessage } from '@/lib/whatsapp'

interface ShareActionsProps {
  url: string
  shopName: string
  shareText?: string
  shareLabel?: string
  statusMessage?: string
  className?: string
}

type Status = 'idle' | 'copied' | 'copied-text' | 'shared' | 'error'

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

/**
 * Copy + native share controls. Uses the Web Share API when the browser has one
 * (most Android phones), and falls back to clipboard copy on desktop browsers.
 */
export function ShareActions({ url, shopName, shareText, shareLabel = 'Share shop', statusMessage, className }: ShareActionsProps) {
  const [status, setStatus] = useState<Status>('idle')
  const resetTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current)
    }
  }, [])

  function flash(next: Status) {
    setStatus(next)
    if (resetTimer.current) window.clearTimeout(resetTimer.current)
    resetTimer.current = window.setTimeout(() => setStatus('idle'), 2800)
  }

  async function copyLink() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
      } else if (!legacyCopy(url)) {
        throw new Error('copy failed')
      }
      flash('copied')
    } catch {
      flash('error')
    }
  }

  async function shareLink() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${shopName} on Urua`,
          // Some share targets ignore `url`, so keep the link in the text as a fallback.
          text: shareText ?? shopShareMessage(shopName, url),
          url,
        })
        flash('shared')
      } catch (error) {
        // Closing the native share sheet is not an error.
        if (error instanceof Error && error.name === 'AbortError') return
        flash('error')
      }
      return
    }
    await copyLink()
  }

  async function copyStatusText() {
    const text = shareText ?? shopShareMessage(shopName, url)
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else if (!legacyCopy(text)) {
        throw new Error('copy failed')
      }
      flash('copied-text')
    } catch {
      flash('error')
    }
  }

  const displayUrl = url.replace(/^https?:\/\//, '')

  return (
    <div className={className}>
      <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper/70 px-4 py-3">
        <Link2 aria-hidden="true" size={17} className="shrink-0 text-muted" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink" title={url}>
          {displayUrl}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={copyLink} className="btn btn-primary">
          {status === 'copied' ? (
            <Check aria-hidden="true" size={17} />
          ) : (
            <Copy aria-hidden="true" size={17} />
          )}
          {status === 'copied' ? 'Copied!' : 'Copy link'}
        </button>
        <button type="button" onClick={shareLink} className="btn btn-outline">
          <Share2 aria-hidden="true" size={17} />
          {shareLabel}
        </button>
        {shareText ? (
          <button type="button" onClick={copyStatusText} className="btn btn-outline col-span-2">
            <Copy aria-hidden="true" size={17} />
            {status === 'copied-text' ? 'Status text copied!' : 'Copy WhatsApp Status text'}
          </button>
        ) : null}
      </div>

      <p
        role="status"
        aria-live="polite"
        className={cn(
          'mt-2.5 min-h-5 text-center text-xs font-medium',
          status === 'error' ? 'text-danger' : 'text-success',
        )}
      >
        {status === 'copied'
          ? 'Link copied. Paste it in WhatsApp.'
          : status === 'copied-text'
            ? 'Ready-to-share message copied.'
          : status === 'shared'
            ? 'Share sheet closed.'
            : status === 'error'
              ? 'Could not copy. Press and hold the link above to copy it.'
              : statusMessage ?? ''}
      </p>
    </div>
  )
}
