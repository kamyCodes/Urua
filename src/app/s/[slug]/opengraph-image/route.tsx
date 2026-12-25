import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { NextResponse } from 'next/server'
import sharp from 'sharp'
import { getPublicStorefrontBySlug } from '@/lib/data/storefronts'
import { initialsFor } from '@/lib/format'
import { getAccent } from '@/lib/palette'
import { getSiteUrl } from '@/lib/site'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { responsiveImage, storagePublicUrl } from '@/lib/supabase/storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SIZE = { width: 1200, height: 630 }

let fontsPromise: Promise<ArrayBuffer[] | null> | null = null

async function readFontFile(fileName: string): Promise<ArrayBuffer> {
  const buffer = await readFile(path.join(process.cwd(), 'src', 'assets', 'fonts', fileName))
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
}

/** Static 600 and 700 WOFF weights keep the preview image in the same typeface as the app. */
async function loadFonts(): Promise<ArrayBuffer[] | null> {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      readFontFile('InstrumentSans-600.woff'),
      readFontFile('InstrumentSans-700.woff'),
    ]).catch((error) => {
      // The image still renders with the built-in fallback font.
      console.error('[og] custom fonts unavailable:', error instanceof Error ? error.message : 'unknown error')
      return null
    })
  }
  return fontsPromise
}

/**
 * Fetch a public image, convert it to a small JPEG and inline it as a data URL.
 * The image renderer behind next/og cannot decode WebP data URLs (it throws
 * "u2 is not iterable"), and our browser uploader prefers WebP. Converting here
 * means the preview card works for every uploaded photo. On any failure the
 * caller falls back to the logo or a monogram, so the card still renders.
 */
async function imageToDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { cache: 'no-store' })
    if (!response.ok) return null
    const contentType = (response.headers.get('content-type') || '').split(';')[0]?.trim() || ''
    if (!contentType.startsWith('image/')) return null
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.byteLength === 0 || buffer.byteLength > 3_000_000) return null

    const jpeg = await sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize({ width: 800, height: 1000, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#fffdf8' })
      .jpeg({ quality: 78 })
      .toBuffer()

    return `data:image/jpeg;base64,${jpeg.toString('base64')}`
  } catch (error) {
    console.error('[og] image could not be prepared:', error instanceof Error ? error.message : 'unknown error')
    return null
  }
}

/**
 * Generated 1200×630 WhatsApp/Twitter preview image, one per storefront.
 * It uses the first visible product photo (or the logo, or a monogram), the shop
 * name, the bio and the chosen accent colour. Cached at the edge for an hour and
 * versioned by metadata, so edits show up immediately when the URL's `v` changes.
 */
export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  if (!isSupabaseConfigured()) return new NextResponse('Not found', { status: 404 })

  const { slug } = await context.params

  let shop
  try {
    shop = await getPublicStorefrontBySlug(slug)
  } catch (error) {
    console.error('[og] storefront lookup failed:', error instanceof Error ? error.message : 'unknown error')
    return new NextResponse('Preview unavailable', { status: 500 })
  }
  if (!shop) return new NextResponse('Not found', { status: 404 })

  const accent = getAccent(shop.accent)
  const host = getSiteUrl().replace(/^https?:\/\//, '')

  const coverProduct = shop.products.find((product) => product.images[0])
  const coverUrl = coverProduct?.images[0] ? responsiveImage(coverProduct.images[0])?.md ?? null : null
  const logoUrl = storagePublicUrl(shop.logoPath)
  const visualDataUrl = coverUrl
    ? await imageToDataUrl(coverUrl)
    : logoUrl
      ? await imageToDataUrl(logoUrl)
      : null
  const hasCoverPhoto = Boolean(visualDataUrl && coverUrl)

  const fontBuffers = await loadFonts()
  const fonts =
    fontBuffers && fontBuffers[0] && fontBuffers[1]
      ? [
          { name: 'Instrument Sans', data: fontBuffers[0], style: 'normal' as const, weight: 600 as const },
          { name: 'Instrument Sans', data: fontBuffers[1], style: 'normal' as const, weight: 700 as const },
        ]
      : undefined

  const bio = shop.bio || 'Browse my pieces and chat with me on WhatsApp.'
  const pieceLabel = `${shop.products.length} ${shop.products.length === 1 ? 'piece' : 'pieces'} inside`

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          padding: '54px 64px 46px',
          backgroundColor: '#f4f0e7',
          color: '#191713',
          fontFamily: fonts ? 'Instrument Sans' : 'sans-serif',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -110,
            top: -130,
            width: 380,
            height: 380,
            borderRadius: 999,
            backgroundColor: accent.soft,
            display: 'flex',
          }}
        />

        {/* Top row: brand + promise */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', fontSize: 38, fontWeight: 700, letterSpacing: '-0.065em' }}>urua</div>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: accent.base,
                marginLeft: 7,
                marginTop: 12,
                display: 'flex',
              }}
            />
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '13px 22px',
              borderRadius: 999,
              backgroundColor: '#191713',
              color: '#fffdf8',
              fontSize: 21,
              fontWeight: 600,
            }}
          >
            <div style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: '#25d366', display: 'flex' }} />
            <div>Shop on WhatsApp</div>
          </div>
        </div>

        {/* Main row: words left, photo card right */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 48,
            flex: 1,
            position: 'relative',
            paddingTop: 18,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, maxWidth: 660 }}>
            <div
              style={{
                display: 'flex',
                fontSize: 76,
                fontWeight: 700,
                lineHeight: 0.99,
                letterSpacing: '-0.045em',
                color: '#191713',
                maxHeight: 226,
                overflow: 'hidden',
              }}
            >
              {shop.name}
            </div>
            <div
              style={{
                display: 'flex',
                marginTop: 22,
                fontSize: 28,
                lineHeight: 1.32,
                color: '#534d43',
                maxHeight: 112,
                overflow: 'hidden',
              }}
            >
              {bio}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 26 }}>
              <div style={{ width: 56, height: 4, borderRadius: 99, backgroundColor: accent.base, display: 'flex' }} />
              <div
                style={{
                  display: 'flex',
                  fontSize: 22,
                  fontWeight: 600,
                  color: '#3a352e',
                  maxWidth: 580,
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                }}
              >
                {host}/s/{shop.slug}
              </div>
            </div>
          </div>

          <div
            style={{
              width: 372,
              height: 416,
              borderRadius: 40,
              backgroundColor: accent.soft,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
              border: '1px solid rgba(25,23,19,0.08)',
            }}
          >
            {visualDataUrl ? (
              <img
                src={visualDataUrl}
                width={hasCoverPhoto ? 372 : 190}
                height={hasCoverPhoto ? 416 : 190}
                alt=""
                style={
                  hasCoverPhoto
                    ? { width: 372, height: 416, objectFit: 'cover' }
                    : { width: 132, height: 132, objectFit: 'contain', borderRadius: 999 }
                }
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 176,
                  height: 176,
                  borderRadius: 999,
                  backgroundColor: accent.base,
                  color: accent.onBase,
                  fontSize: 72,
                  fontWeight: 700,
                  letterSpacing: '-0.04em',
                }}
              >
                {initialsFor(shop.name)}
              </div>
            )}

            {shop.products.length > 0 ? (
              <div
                style={{
                  position: 'absolute',
                  left: 18,
                  bottom: 18,
                  display: 'flex',
                  padding: '12px 18px',
                  borderRadius: 999,
                  backgroundColor: '#fffdf8',
                  color: '#191713',
                  fontSize: 20,
                  fontWeight: 600,
                }}
              >
                {pieceLabel}
              </div>
            ) : null}
          </div>
        </div>

        {/* Footer row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
            fontSize: 22,
            color: '#6b6458',
          }}
        >
          <div>Tap to browse. Chat on WhatsApp.</div>
          <div style={{ fontWeight: 600, color: '#191713' }}>One link. Always open.</div>
        </div>
      </div>
    ),
    {
      ...SIZE,
      fonts,
      headers: {
        'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
      },
    },
  )
}
