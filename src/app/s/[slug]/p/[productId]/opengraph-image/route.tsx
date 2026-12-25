import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { NextResponse } from 'next/server'
import sharp from 'sharp'
import { getPublicStorefrontBySlug } from '@/lib/data/storefronts'
import { formatNaira } from '@/lib/format'
import { getAccent } from '@/lib/palette'
import { getSiteUrl } from '@/lib/site'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { responsiveImage } from '@/lib/supabase/storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SIZE = { width: 1200, height: 630 }

async function imageToDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { cache: 'no-store' })
    if (!response.ok) return null
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.startsWith('image/')) return null
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.byteLength === 0 || buffer.byteLength > 3_000_000) return null
    const jpeg = await sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize({ width: 760, height: 760, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#fffdf8' })
      .jpeg({ quality: 82 })
      .toBuffer()
    return `data:image/jpeg;base64,${jpeg.toString('base64')}`
  } catch {
    return null
  }
}

async function readFontFile(fileName: string): Promise<ArrayBuffer | null> {
  try {
    const buffer = await readFile(path.join(process.cwd(), 'src', 'assets', 'fonts', fileName))
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
  } catch {
    return null
  }
}

export async function GET(_request: Request, context: { params: Promise<{ slug: string; productId: string }> }) {
  if (!isSupabaseConfigured()) return new NextResponse('Not found', { status: 404 })
  const { slug, productId } = await context.params
  const shop = await getPublicStorefrontBySlug(slug)
  if (!shop) return new NextResponse('Not found', { status: 404 })
  const product = shop.products.find((item) => item.id === productId)
  if (!product) return new NextResponse('Not found', { status: 404 })

  const accent = getAccent(shop.accent)
  const host = getSiteUrl().replace(/^https?:\/\//, '')
  const cover = product.images[0]
  const coverUrls = cover ? responsiveImage(cover) : null
  const visualDataUrl = coverUrls ? await imageToDataUrl(coverUrls.md) : null

  const [font600, font700] = await Promise.all([
    readFontFile('InstrumentSans-600.woff'),
    readFontFile('InstrumentSans-700.woff'),
  ])
  const fonts =
    font600 && font700
      ? [
          { name: 'Instrument Sans', data: font600, style: 'normal' as const, weight: 600 as const },
          { name: 'Instrument Sans', data: font700, style: 'normal' as const, weight: 700 as const },
        ]
      : undefined

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 48,
          padding: '54px 64px',
          backgroundColor: '#f4f0e7',
          color: '#191713',
          fontFamily: fonts ? 'Instrument Sans' : 'sans-serif',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -140,
            bottom: -180,
            width: 460,
            height: 460,
            borderRadius: 999,
            backgroundColor: accent.soft,
            display: 'flex',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, maxWidth: 620, position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', fontSize: 36, fontWeight: 700, letterSpacing: '-0.06em' }}>
              urua
              <div style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: accent.base, marginLeft: 7, marginTop: 11 }} />
            </div>
            <div style={{ display: 'flex', padding: '12px 18px', borderRadius: 999, backgroundColor: '#191713', color: '#fffdf8', fontSize: 18, fontWeight: 600 }}>
              {product.inStock ? 'Available now' : 'Ask for restock'}
            </div>
          </div>
          <div style={{ display: 'flex', fontSize: 68, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.045em', marginTop: 74, maxHeight: 150, overflow: 'hidden' }}>
            {product.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 24 }}>
            <div style={{ display: 'flex', fontSize: 38, fontWeight: 700, color: accent.base }}>{formatNaira(product.priceNaira)}</div>
          </div>
          <div style={{ display: 'flex', fontSize: 25, color: '#534d43', marginTop: 18, maxHeight: 72, overflow: 'hidden' }}>
            {product.description || `Message ${shop.name} on WhatsApp for details.`}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 28 }}>
            <div style={{ width: 50, height: 4, borderRadius: 99, backgroundColor: accent.base, display: 'flex' }} />
            <div style={{ display: 'flex', fontSize: 20, fontWeight: 600, color: '#3a352e', maxWidth: 540, overflow: 'hidden', whiteSpace: 'nowrap' }}>
              {shop.name} · {host}/s/{shop.slug}
            </div>
          </div>
        </div>
        <div
          style={{
            width: 420,
            height: 520,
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
            <img src={visualDataUrl} width={420} height={520} style={{ width: 420, height: 520, objectFit: 'cover' }} />
          ) : (
            <div style={{ display: 'flex', width: 176, height: 176, borderRadius: 999, backgroundColor: accent.base, color: accent.onBase, alignItems: 'center', justifyContent: 'center', fontSize: 72, fontWeight: 700 }}>
              {product.name.slice(0, 1).toUpperCase()}
            </div>
          )}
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
