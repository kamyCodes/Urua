import type { Metadata } from 'next'
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Eye,
  Link2,
  MessageCircle,
  Palette,
  Share2,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { Wordmark } from '@/components/Wordmark'
import { ACCENTS, ACCENT_KEYS } from '@/lib/palette'
import { getSiteUrl } from '@/lib/site'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Urua — Your shop. One link.',
  description:
    'Urua gives small vendors in Nigeria one shareable storefront link for WhatsApp. Add your products once, share the link everywhere, and chat with customers on WhatsApp.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Urua — Your shop. One link.',
    description:
      'Urua gives small vendors in Nigeria one shareable storefront link for WhatsApp.',
    url: '/',
    type: 'website',
  },
}

const DEMO_PRODUCTS = [
  {
    name: 'Gold Hoop Earrings',
    price: '₦8,500',
    img: '/images/earrings-480.webp',
    imgSet: '/images/earrings-480.webp 480w, /images/earrings-800.webp 800w',
  },
  {
    name: 'Pearl Bead Bag',
    price: '₦24,000',
    img: '/images/bag-480.webp',
    imgSet: '/images/bag-480.webp 480w, /images/bag-800.webp 800w',
  },
  {
    name: 'Cat-Eye Shades',
    price: '₦9,500',
    img: '/images/sunglasses-480.webp',
    imgSet: '/images/sunglasses-480.webp 480w, /images/sunglasses-800.webp 800w',
  },
]

const VALUE_ITEMS = [
  {
    icon: Link2,
    title: 'One link',
    body: 'Share it on Status, in group chats or in DMs.',
  },
  {
    icon: Clock,
    title: 'Always open',
    body: 'No 24-hour expiry. Your shop waits for customers.',
  },
  {
    icon: MessageCircle,
    title: 'Chats in WhatsApp',
    body: 'Buyers land in your DMs with the exact item named.',
  },
  {
    icon: Zap,
    title: 'Light by design',
    body: 'Small compressed photos. Fast pages on small data.',
  },
]

const FEATURES = [
  {
    icon: Palette,
    title: 'Your brand, not a template',
    body: 'Add your logo, choose from six accents, and let the shop look like yours.',
  },
  {
    icon: Sparkles,
    title: 'A link preview that sells',
    body: 'Your shop name, bio and a clean photo show up before anyone taps.',
  },
  {
    icon: Zap,
    title: 'Fast on small data',
    body: 'Photos shrink on your phone before upload and load only when seen.',
  },
  {
    icon: TrendingUp,
    title: 'Numbers you can use',
    body: 'Shop views, a simple weekly chart and WhatsApp taps per product. Nothing noisy.',
  },
]

function MiniProduct({ product }: { product: (typeof DEMO_PRODUCTS)[number] }) {
  return (
    <div className="rounded-[14px] bg-cream p-1.5 shadow-[0_6px_18px_-10px_rgba(25,23,19,0.25)]">
      <img
        src={product.img}
        srcSet={product.imgSet}
        sizes="110px"
        alt=""
        width={480}
        height={600}
        loading="eager"
        decoding="async"
        className="aspect-[4/5] w-full rounded-[10px] object-cover"
      />
      <p className="mt-1.5 truncate px-0.5 text-[10px] font-semibold leading-tight tracking-[-0.01em]">
        {product.name}
      </p>
      <p className="px-0.5 pb-0.5 text-[10px] font-semibold tabular-nums text-muted">{product.price}</p>
    </div>
  )
}

function HeroStorefrontMock() {
  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div className="brand-dark-surface relative overflow-hidden rounded-[36px] bg-ink px-5 pb-7 pt-7 sm:px-8 sm:pb-8 sm:pt-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-60 w-60 rounded-full bg-lime/[0.13]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-8 h-48 w-48 rounded-full border-[30px] border-cream/[0.05]"
        />

        <div className="relative flex items-center justify-between gap-4 text-cream">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lime">Live shop</p>
            <p className="mt-1 text-sm text-cream/60">One link, open to everyone.</p>
          </div>
          <span className="pill bg-cream/10 text-cream/75">urua</span>
        </div>

        <div className="relative mx-auto mt-6 w-[252px] sm:w-[280px]">
          <div className="overflow-hidden rounded-[38px] border-[7px] border-[#2c2925] bg-cream shadow-float">
            <div className="flex justify-center pb-1.5 pt-2.5">
              <span aria-hidden="true" className="h-1.5 w-16 rounded-full bg-ink/15" />
            </div>

            <div className="px-4 pb-4 pt-2" style={{ backgroundColor: ACCENTS.clay.soft }}>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-[-0.06em]">
                  urua<span style={{ color: ACCENTS.clay.base }}>.</span>
                </span>
                <span className="text-[9px] font-medium text-ink/45">Shop on WhatsApp</span>
              </div>
              <div className="mt-3 flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-cream"
                  style={{ backgroundColor: ACCENTS.clay.base }}
                >
                  AA
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold leading-tight tracking-[-0.03em]">
                    Ada&rsquo;s Accessories
                  </p>
                  <p className="mt-0.5 text-[9px] leading-snug text-ink/55">
                    Handpicked earrings, bags and extras. Based in Uyo.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 p-3">
              {DEMO_PRODUCTS.slice(0, 2).map((product) => (
                <div key={product.name}>
                  <img
                    src={product.img}
                    srcSet={product.imgSet}
                    sizes="120px"
                    alt=""
                    width={480}
                    height={600}
                    loading="eager"
                    decoding="async"
                    className="aspect-[4/5] w-full rounded-[12px] object-cover"
                  />
                  <p className="mt-1.5 truncate text-[10px] font-semibold leading-tight tracking-[-0.01em]">
                    {product.name}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold tabular-nums text-ink/60">{product.price}</p>
                </div>
              ))}
            </div>

            <div className="px-3 pb-4">
              <div
                className="flex h-10 items-center justify-center gap-1.5 rounded-full text-[11px] font-semibold text-cream"
                style={{ backgroundColor: ACCENTS.clay.base }}
              >
                <WhatsAppIcon size={14} />
                Chat on WhatsApp
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating cards sit outside the clipping panel so they can overlap its edges. */}
      <div className="absolute bottom-24 z-20 hidden w-[232px] rounded-2xl rounded-bl-md border border-black/5 bg-cream p-3 shadow-float lg:-left-36 lg:block xl:-left-24">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white">
            <WhatsAppIcon size={15} />
          </span>
          <div>
            <p className="text-[11px] font-semibold leading-none">New chat from your shop</p>
            <p className="mt-1 text-[10px] text-muted">now</p>
          </div>
        </div>
        <p className="mt-2.5 rounded-xl rounded-tl-sm bg-[#e7f6dc] px-2.5 py-2 text-[11px] leading-snug text-ink/80">
          Hi, I&rsquo;m interested in the <span className="font-semibold text-ink">Gold Hoop Earrings</span> from your
          storefront.
        </p>
      </div>

      <div className="absolute -right-1 top-24 z-20 hidden items-center gap-2.5 rounded-2xl border border-black/5 bg-cream px-3.5 py-2.5 text-ink shadow-float sm:flex lg:-right-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime text-ink">
          <Eye aria-hidden="true" size={15} />
        </span>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">Shop views</p>
          <p className="mt-0.5 text-xs font-semibold leading-tight">Your page is getting seen</p>
        </div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  const siteUrl = getSiteUrl()
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}#organization`,
        name: 'Urua',
        url: siteUrl,
        description:
          'Urua gives small vendors in Nigeria one shareable storefront link for WhatsApp.',
        logo: `${siteUrl}/icons/icon-512.png`,
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}#website`,
        url: siteUrl,
        name: 'Urua',
        description:
          'Create a shareable storefront link and chat with customers on WhatsApp.',
        publisher: { '@id': `${siteUrl}#organization` },
        inLanguage: 'en-NG',
      },
    ],
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-paper">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <header className="sticky top-0 z-50 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Wordmark />

          <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
            <Link
              href="/marketplace"
              className="inline-flex min-h-12 items-center text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              Marketplace
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex min-h-12 items-center text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              How it works
            </a>
            <a
              href="#why-urua"
              className="inline-flex min-h-12 items-center text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              Why Urua
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-12 items-center rounded-full px-3 text-sm font-semibold transition-colors hover:text-muted sm:px-4"
            >
              Log in
            </Link>
            <Link href="/get-started" className="btn btn-primary px-4 text-sm sm:px-5">
              <span className="sm:hidden">Open shop</span>
              <span className="hidden sm:inline">Get started</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-lime/25 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-14 pt-10 sm:px-8 sm:pb-16 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-20 lg:pt-20">
            <div>
              <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-cream/70 px-3.5 py-2 text-[11px] font-semibold tracking-[-0.005em] text-ink/75 sm:text-xs">
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                Built for vendors in Uyo and across Nigeria
              </p>

              <h1 className="display mt-6 text-balance text-[2.75rem] sm:text-[3.7rem] lg:text-[4.15rem] xl:text-[4.55rem]">
                What happens when{' '}
                <span className="relative inline-block">
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-[-0.08em] bottom-[0.07em] -z-10 h-[0.34em] -rotate-1 rounded-sm bg-lime"
                  />
                  your Status disappears?
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted sm:text-lg">
                Keep a shop that stays open. Urua gives you one beautiful link to share on WhatsApp, so customers can
                browse and chat with you long after your post is gone.
              </p>

              <div className="mt-8 flex flex-col gap-3 min-[440px]:flex-row">
                <Link href="/get-started" className="btn btn-primary w-full px-6 text-base min-[440px]:w-auto">
                  Create a shop that stays open
                  <ArrowRight aria-hidden="true" size={18} />
                </Link>
                <Link href="/marketplace" className="btn btn-outline w-full px-6 text-base min-[440px]:w-auto">
                  Browse marketplace
                </Link>
                <a href="#how-it-works" className="btn btn-outline w-full px-6 text-base min-[440px]:w-auto">
                  See how it works
                </a>
              </div>

              <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted sm:text-[13px]">
                {['Free to start', 'No card needed', 'No commission'].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="flex h-4 w-4 items-center justify-center rounded-full bg-ink text-lime"
                    >
                      <Check size={10} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="animate-rise">
              <HeroStorefrontMock />
            </div>
          </div>
        </section>

        {/* Value strip */}
        <section aria-label="Why Urua" className="border-y border-line bg-cream/55">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-5 gap-y-8 px-5 py-9 sm:px-8 lg:grid-cols-4 lg:gap-8 lg:py-10">
            {VALUE_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="flex flex-col gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink"
                  >
                    <Icon size={18} />
                  </span>
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em]">{item.title}</h2>
                  <p className="text-sm leading-relaxed text-muted">{item.body}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow text-muted">How it works</p>
            <h2 className="display mt-4 text-balance text-[2.25rem] sm:text-[3.1rem]">
              From Status to storefront in three steps.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              No coding. No website builder. If you can post a photo on WhatsApp, you can open your shop.
            </p>
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {/* Step 1 */}
            <article className="card flex flex-col overflow-hidden">
              <div className="m-2 h-56 overflow-hidden rounded-[20px] bg-paper">
                <div className="grid h-full grid-cols-3 items-center gap-2.5 px-4">
                  {DEMO_PRODUCTS.map((product, index) => (
                    <div
                      key={product.name}
                      className={cn(
                        'rounded-2xl bg-cream p-1.5 shadow-[0_10px_24px_-16px_rgba(25,23,19,0.35)]',
                        index === 0 && '-translate-y-1.5',
                        index === 1 && 'translate-y-2',
                        index === 2 && '-translate-y-1',
                      )}
                    >
                      <img
                        src={product.img}
                        srcSet={product.imgSet}
                        sizes="120px"
                        alt=""
                        width={480}
                        height={600}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[4/5] w-full rounded-xl object-cover"
                      />
                      <p className="mt-1.5 truncate px-0.5 text-[10px] font-semibold leading-tight">
                        {product.name}
                      </p>
                      <p className="px-0.5 pb-0.5 text-[10px] font-semibold tabular-nums text-muted">
                        {product.price}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-1 flex-col px-5 pb-6 pt-4 sm:px-6">
                <div className="flex items-center gap-2.5 text-muted">
                  <span className="text-xs font-semibold tabular-nums">01</span>
                  <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
                  <span className="eyebrow">Add products</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold tracking-[-0.03em]">Add your pieces.</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">
                  Take photos, set prices in naira and mark anything sold out. We shrink the photos before upload, so
                  your shop stays light.
                </p>
              </div>
            </article>

            {/* Step 2 */}
            <article className="card flex flex-col overflow-hidden">
              <div className="m-2 flex h-56 flex-col items-center justify-center gap-4 overflow-hidden rounded-[20px] bg-paper px-5">
                <div className="flex w-full max-w-[268px] items-center gap-2.5 rounded-full border border-black/5 bg-cream px-3 py-2.5 shadow-[0_10px_24px_-16px_rgba(25,23,19,0.35)]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime text-ink">
                    <Link2 aria-hidden="true" size={16} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                    urua.shop/s/ada-accessories
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
                  <span aria-hidden="true" className="h-px w-7 bg-line-strong" />
                  paste it anywhere
                  <span aria-hidden="true" className="h-px w-7 bg-line-strong" />
                </div>
                <div className="flex items-center gap-3" aria-hidden="true">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25d366] text-white shadow-sm">
                    <WhatsAppIcon size={19} />
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-lime shadow-sm">
                    <Share2 size={18} />
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-cream text-ink shadow-sm">
                    <Copy size={17} />
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col px-5 pb-6 pt-4 sm:px-6">
                <div className="flex items-center gap-2.5 text-muted">
                  <span className="text-xs font-semibold tabular-nums">02</span>
                  <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
                  <span className="eyebrow">Share the link</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold tracking-[-0.03em]">Share one link.</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">
                  Post it on your Status, drop it in group chats or send it to a customer. It never expires after 24
                  hours.
                </p>
              </div>
            </article>

            {/* Step 3 */}
            <article className="card flex flex-col overflow-hidden">
              <div className="m-2 flex h-56 items-center justify-center overflow-hidden rounded-[20px] bg-paper px-5">
                <div className="w-full max-w-[276px] rounded-[22px] rounded-bl-md border border-black/5 bg-cream p-3.5 shadow-[0_14px_30px_-18px_rgba(25,23,19,0.35)]">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white">
                      <WhatsAppIcon size={16} />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold leading-none">Ada&rsquo;s Accessories</p>
                      <p className="mt-1 text-[10px] text-muted">on WhatsApp · now</p>
                    </div>
                  </div>
                  <p className="mt-3 rounded-2xl rounded-tl-sm bg-[#e7f6dc] px-3.5 py-3 text-[13px] leading-relaxed text-ink/80">
                    Hi, I&rsquo;m interested in the{' '}
                    <span className="font-semibold text-ink">Gold Hoop Earrings</span> from your storefront.
                  </p>
                </div>
              </div>
              <div className="flex flex-1 flex-col px-5 pb-6 pt-4 sm:px-6">
                <div className="flex items-center gap-2.5 text-muted">
                  <span className="text-xs font-semibold tabular-nums">03</span>
                  <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
                  <span className="eyebrow">Chat and sell</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold tracking-[-0.03em]">Let them start the chat.</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">
                  One tap opens WhatsApp with a message that names the product. You take it from there, just like you
                  always have.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Why Urua */}
        <section id="why-urua" className="mx-auto max-w-6xl scroll-mt-24 px-5 sm:px-8">
          <div className="brand-dark-surface relative overflow-hidden rounded-[36px] bg-ink px-5 py-10 text-cream sm:px-10 sm:py-12 lg:px-14 lg:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border-[42px] border-lime/10"
            />
            <div className="relative grid items-center gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
              <div className="relative mx-auto w-full max-w-[360px] lg:max-w-none">
                <div
                  aria-hidden="true"
                  className="absolute -bottom-3 -left-3 h-full w-full rounded-[30px] border border-lime/35"
                />
                <div className="relative overflow-hidden rounded-[28px]">
                  <img
                    src="/images/vendor-640.webp"
                    srcSet="/images/vendor-640.webp 640w, /images/vendor-960.webp 960w"
                    sizes="(min-width: 1024px) 380px, 90vw"
                    width={960}
                    height={1200}
                    alt="A Nigerian vendor wearing a patterned headwrap and statement earrings"
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/5] w-full object-cover"
                  />
                  <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl bg-ink/80 px-4 py-3 backdrop-blur-md">
                    <div>
                      <p className="text-xs font-semibold text-cream">Built for vendors like you</p>
                      <p className="mt-0.5 text-[11px] text-cream/55">From Uyo to every group chat.</p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime text-ink"
                    >
                      <MessageCircle size={16} />
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <p className="eyebrow flex items-center gap-2 text-lime">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-lime" />
                  Built for how you already sell
                </p>
                <h2 className="display mt-4 max-w-[16ch] text-balance text-[2.2rem] text-cream sm:text-[2.9rem] lg:text-[3.3rem]">
                  You already sell on WhatsApp. Now give it a shop front.
                </h2>
                <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-cream/65 sm:text-base">
                  No new app to learn. No website builder. Add your pieces once, share your link, and keep every
                  conversation where it already happens.
                </p>

                <div className="mt-6 flex items-center gap-3">
                  <div className="flex -space-x-1.5" aria-hidden="true">
                    {ACCENT_KEYS.map((key) => (
                      <span
                        key={key}
                        className="h-6 w-6 rounded-full border-2 border-ink"
                        style={{ backgroundColor: ACCENTS[key].base }}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-cream/55">Six accents. One looks like you.</p>
                </div>

                <ul className="mt-8 space-y-5">
                  {FEATURES.map((feature) => {
                    const Icon = feature.icon
                    return (
                      <li key={feature.title} className="flex gap-4">
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream/[0.07] text-lime"
                        >
                          <Icon size={18} />
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-cream sm:text-[15px]">{feature.title}</h3>
                          <p className="mt-1 text-sm leading-relaxed text-cream/55">{feature.body}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>

                <Link href="/signup" className="btn btn-lime mt-8">
                  Open your shop
                  <ArrowRight aria-hidden="true" size={17} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="lime-cta relative overflow-hidden rounded-[36px] bg-lime px-6 py-12 text-center sm:px-10 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full border-[32px] border-ink/[0.07]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full border-[36px] border-ink/[0.06]"
            />
            <div className="relative mx-auto max-w-2xl">
              <p className="eyebrow text-ink/55">Ready when you are</p>
              <h2 className="display mt-4 text-balance text-[2.25rem] sm:text-[3.25rem]">
                Your shop deserves more than 24 hours.
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-ink/70">
                Create your storefront today. Share one link. Let customers start the chat for you.
              </p>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 min-[440px]:flex-row">
                <Link href="/signup" className="btn btn-primary w-full min-[440px]:w-auto">
                  Open your shop — it&rsquo;s free
                  <ArrowRight aria-hidden="true" size={17} />
                </Link>
                <Link href="/login" className="btn btn-outline w-full border-ink/25 min-[440px]:w-auto">
                  Log in
                </Link>
              </div>
              <p className="mt-4 text-xs font-medium text-ink/55">No card needed. Set up in a few minutes.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-8 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <Wordmark />
            <p className="text-sm text-muted">One link for your shop. Built for small vendors in Nigeria.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-medium">
            <a href="#how-it-works" className="inline-flex min-h-12 items-center text-muted transition-colors hover:text-ink">
              How it works
            </a>
            <Link href="/signup" className="inline-flex min-h-12 items-center text-muted transition-colors hover:text-ink">
              Open your shop
            </Link>
            <Link href="/login" className="inline-flex min-h-12 items-center text-muted transition-colors hover:text-ink">
              Log in
            </Link>
            <Link href="/policies" className="inline-flex min-h-12 items-center text-muted transition-colors hover:text-ink">
              Policies
            </Link>
          </nav>
        </div>
        <div className="mx-auto max-w-6xl px-5 pb-7 text-xs text-muted sm:px-8">
          © 2026 Urua. Storefront example on this page is illustrative. Landing photos are free-licence stock.
        </div>
      </footer>
    </div>
  )
}
