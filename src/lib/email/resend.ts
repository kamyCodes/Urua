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

interface BrandedEmailOptions {
  preheader: string
  body: string
  actionLabel: string
  actionUrl: string
  footerNote: string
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

function brandedEmail({ preheader, body, actionLabel, actionUrl, footerNote }: BrandedEmailOptions): string {
  const siteUrl = escapeHtml(getSiteUrl())
  const safeActionUrl = escapeHtml(actionUrl)
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;padding:0;background-color:#f4f0e7;color:#191713;font-family:Arial,Helvetica,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f0e7;">
      <tr><td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#fffdf8;border:1px solid #e0d9cc;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:22px 28px;background-color:#191713;">
              <span style="font-size:26px;font-weight:700;letter-spacing:-2px;color:#fffdf8;">urua<span style="color:#c8f36b;">.</span></span>
              <div style="margin-top:4px;font-size:12px;letter-spacing:1px;color:#c8c2b6;">YOUR SHOP. ONE LINK.</div>
            </td>
          </tr>
          <tr><td style="padding:32px 28px 20px;">${body}</td></tr>
          <tr>
            <td align="left" style="padding:0 28px 30px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr><td align="center" style="border-radius:999px;background-color:#191713;">
                  <a href="${safeActionUrl}" style="display:inline-block;padding:14px 22px;border:1px solid #191713;border-radius:999px;color:#fffdf8;font-size:15px;font-weight:700;text-decoration:none;">${escapeHtml(actionLabel)}</a>
                </td></tr>
              </table>
              <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#6b6458;">${escapeHtml(footerNote)}</p>
            </td>
          </tr>
          <tr><td style="padding:18px 28px;border-top:1px solid #e0d9cc;font-size:12px;line-height:1.6;color:#6b6458;">
            Sent by <a href="${siteUrl}" style="color:#191713;font-weight:700;text-decoration:underline;">Urua</a> · Your shop. One link.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`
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
  const html = brandedEmail({
    preheader: heading,
    body: `<h1 style="margin:0 0 14px;font-size:25px;line-height:1.25;letter-spacing:-0.5px;color:#191713;">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#4d493f;">Here’s the latest message:</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f0e7;border-left:4px solid #c8f36b;border-radius:4px 12px 12px 4px;">
        <tr><td style="padding:16px 18px;font-size:15px;line-height:1.65;color:#191713;">${escapeHtml(message).replace(/\n/g, '<br>')}</td></tr>
      </table>`,
    actionLabel: 'Open conversation',
    actionUrl: conversationUrl,
    footerNote: 'You’re receiving this because chat email notifications are enabled for this conversation.',
  })

  return deliverEmail(
    input.to,
    `${input.recipient === 'vendor' ? 'New customer message' : 'New reply'} — ${safeShopName} on Urua`,
    `${heading}:\n\n${message}\n\nOpen your conversation: ${conversationUrl}`,
    html,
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
  const html = brandedEmail({
    preheader: `A customer reported ${safeShopName}.`,
    body: `<h1 style="margin:0 0 18px;font-size:25px;line-height:1.25;letter-spacing:-0.5px;color:#191713;">Storefront report received</h1>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#4d493f;">A customer reported <strong>${escapeHtml(input.storefrontName)}</strong>.</p>
      <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#191713;">Reason</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#4d493f;">${escapeHtml(input.reason)}</p>
      <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#191713;">Details</p>
      <p style="margin:0;font-size:15px;line-height:1.65;color:#4d493f;">${escapeHtml(details).replace(/\n/g, '<br>')}</p>`,
    actionLabel: 'Review storefront',
    actionUrl: shopUrl,
    footerNote: 'This is an automated support notification for a customer-submitted report.',
  })
  return deliverEmail(
    to,
    `Storefront report: ${safeShopName}`,
    `A customer reported ${input.storefrontName} (${shopUrl}).\nReason: ${input.reason}\nDetails: ${details}`,
    html,
    'report',
  )
}
