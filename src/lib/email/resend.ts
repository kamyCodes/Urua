import 'server-only'
import { getSiteUrl } from '@/lib/site'

interface ChatNotification {
  to: string
  recipient: 'customer' | 'vendor'
  shopName: string
  threadId: string
  message: string
}

interface StorefrontReportEmail {
  storefrontName: string
  storefrontSlug: string
  reason: string
  details: string
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character] ?? character
  })
}

async function deliverEmail(to: string, subject: string, text: string, html: string, kind: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.CHAT_EMAIL_FROM
  if (!apiKey || !from) {
    console.error(`[${kind} email] RESEND_API_KEY and CHAT_EMAIL_FROM are required to send notifications.`)
    return false
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[${kind} email] Resend rejected notification:`, response.status, errorText.slice(0, 500))
      return false
    }
    return true
  } catch (error) {
    console.error(`[${kind} email] notification request failed:`, error instanceof Error ? error.message : 'unknown error')
    return false
  }
}

export async function sendChatNotification(input: ChatNotification): Promise<boolean> {
  const conversationUrl = input.recipient === 'vendor'
    ? `${getSiteUrl()}/dashboard/messages/${encodeURIComponent(input.threadId)}`
    : `${getSiteUrl()}/messages/${encodeURIComponent(input.threadId)}`
  const message = input.message.slice(0, 280)
  const heading = input.recipient === 'vendor'
    ? `A customer sent a message to ${input.shopName}`
    : `${input.shopName} replied to your message`
  const safeShopName = input.shopName.replace(/[\r\n]/g, ' ').slice(0, 60)

  return deliverEmail(
    input.to,
    `${input.recipient === 'vendor' ? 'New customer message' : 'New reply'} — ${safeShopName} on Urua`,
    `${heading}:\n\n${message}\n\nOpen your conversation: ${conversationUrl}`,
    `<p>${escapeHtml(heading)}:</p><blockquote>${escapeHtml(message).replace(/\n/g, '<br>')}</blockquote><p><a href="${escapeHtml(conversationUrl)}">Open your conversation</a></p>`,
    'chat',
  )
}

export async function sendStorefrontReportEmail(input: StorefrontReportEmail): Promise<boolean> {
  const to = process.env.SUPPORT_EMAIL
  if (!to) {
    console.error('[report email] SUPPORT_EMAIL is required for report alerts.')
    return false
  }

  const shopUrl = `${getSiteUrl()}/s/${encodeURIComponent(input.storefrontSlug)}`
  const details = input.details || '(No additional details)'
  const safeShopName = input.storefrontName.replace(/[\r\n]/g, ' ').slice(0, 60)
  return deliverEmail(
    to,
    `Storefront report: ${safeShopName}`,
    `A customer reported ${input.storefrontName} (${shopUrl}).\nReason: ${input.reason}\nDetails: ${details}`,
    `<p>A customer reported <a href="${escapeHtml(shopUrl)}">${escapeHtml(input.storefrontName)}</a>.</p><p><strong>Reason:</strong> ${escapeHtml(input.reason)}</p><p><strong>Details:</strong><br>${escapeHtml(details).replace(/\n/g, '<br>')}</p>`,
    'report',
  )
}
