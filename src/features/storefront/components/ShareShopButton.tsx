'use client'

import { Check, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ShareShopButtonProps {
  shopName: string
  className?: string
}

/** Opens the native share sheet on phones and falls back to copying the link. */
export function ShareShopButton({ shopName, className }: ShareShopButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: shopName, text: `Shop ${shopName} on WhatsApp`, url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleShare}
      className={cn('h-12 rounded-full bg-card px-5 text-sm font-semibold', className)}
    >
      {copied ? <Check data-icon="inline-start" /> : <Share2 data-icon="inline-start" />}
      <span aria-live="polite">{copied ? 'Link copied' : 'Share shop'}</span>
    </Button>
  )
}
