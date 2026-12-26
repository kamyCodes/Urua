import { createHmac, randomUUID } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createSupabasePublicClient, createSupabaseServerClient } from '@/lib/supabase/server'
import { eventInputSchema } from '@/lib/validation/events'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Fallback salt for local development only. Set EVENT_RATE_SALT in production so
// all serverless instances compute the same throttling keys.
let fallbackSalt: string | null = null

function getSalt(): string {
  const fromEnv = process.env.EVENT_RATE_SALT?.trim()
  if (fromEnv && fromEnv.length >= 16) return fromEnv
  if (!fallbackSalt) fallbackSalt = randomUUID()
  return fallbackSalt
}

/**
 * Build a keyed hash of coarse request details for throttling.
 * The raw IP and user agent never leave this function and are never stored.
 */
function throttleKeyFor(request: NextRequest): string {
  const realIp = request.headers.get('x-real-ip')?.trim()
  const forwardedIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip = realIp || forwardedIp || 'unknown-ip'
  const userAgent = (request.headers.get('user-agent') || 'unknown-agent').slice(0, 256)
  return createHmac('sha256', getSalt()).update(`${ip}|${userAgent}`).digest('hex')
}

function noContent(): NextResponse {
  return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}

/**
 * Anonymous event capture. The browser sends only: event type, shop slug and
 * optional product id. Database rate limiting (60 events / 10 min per hashed key)
 * lives in the record_storefront_event RPC.
 */
export async function POST(request: NextRequest) {
  const contentType = request.headers.get('content-type') || ''
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return NextResponse.json({ ok: false }, { status: 415 })
  }

  const contentLength = Number(request.headers.get('content-length') || '0')
  if (Number.isFinite(contentLength) && contentLength > 2048) {
    return NextResponse.json({ ok: false }, { status: 413 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  const parsed = eventInputSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  if (!isSupabaseConfigured()) return noContent()

  try {
    if (parsed.data.type !== 'whatsapp_tap') {
      const sessionClient = await createSupabaseServerClient()
      const { data: userData, error: authError } = await sessionClient.auth.getUser()

      if (authError && authError.name !== 'AuthSessionMissingError') {
        console.error('[events] visitor session lookup failed:', authError.message)
        return NextResponse.json({ ok: false }, { status: 503 })
      }

      if (userData.user) {
        const { data: ownStorefront, error: storefrontError } = await sessionClient
          .from('storefronts')
          .select('id')
          .eq('slug', parsed.data.slug)
          .eq('owner_id', userData.user.id)
          .maybeSingle()

        if (storefrontError) {
          console.error('[events] storefront owner lookup failed:', storefrontError.message)
          return NextResponse.json({ ok: false }, { status: 503 })
        }
        if (ownStorefront) return noContent()
      }
    }

    const supabase = createSupabasePublicClient()
    const { data, error } = await supabase.rpc('record_storefront_event', {
      p_slug: parsed.data.slug,
      p_product_id: parsed.data.type === 'storefront_view' ? null : (parsed.data.productId ?? null),
      p_event_type: parsed.data.type,
      p_throttle_key: throttleKeyFor(request),
    })

    if (error) {
      console.error('[events] RPC failed:', error.message)
      return NextResponse.json({ ok: false }, { status: 500 })
    }

    if (!data) return noContent()
    return NextResponse.json(
      { ok: true, recorded: true },
      { status: 202, headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    console.error('[events] capture failed:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json({ ok: false }, { status: 503 })
  }
}
