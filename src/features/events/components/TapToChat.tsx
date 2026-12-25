'use client'

import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react'
import { recordEvent } from '@/features/events/client'

interface TapToChatProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string
  slug: string
  /** Set on product pages so the vendor sees which product got the tap. */
  productId?: string | null
  children: ReactNode
}

/**
 * A wa.me link that records one anonymous tap before opening WhatsApp.
 * The event call is non-blocking, so the chat opens immediately on slow networks.
 */
export function TapToChat({ href, slug, productId = null, children, onClick, ...rest }: TapToChatProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    recordEvent({ type: 'whatsapp_tap', slug, productId })
    onClick?.(event)
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={handleClick} {...rest}>
      {children}
    </a>
  )
}
