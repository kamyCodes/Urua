import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/instrument-sans'
import './globals.css'
import { Analytics } from '@vercel/analytics/next'
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister'
import { PremiumPageMotion } from '@/components/PremiumPageMotion'
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, getSiteUrl } from '@/lib/site'

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Urua',
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Urua — Your shop. One link.',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: ['/opengraph-image'],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f4f0e7',
  colorScheme: 'light dark',
}

const THEME_BOOTSTRAP = `(() => {
  const stored = document.cookie.split('; ').find((item) => item.startsWith('urua-theme='))?.split('=')[1]
  const initialPreference = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const apply = () => {
    const preference = document.documentElement.dataset.theme || initialPreference
    document.documentElement.dataset.theme = preference
    document.documentElement.classList.toggle('dark', preference === 'dark' || (preference === 'system' && media.matches))
  }
  apply()
  media.addEventListener('change', apply)
  window.addEventListener('pageshow', (event) => {
    const pathname = window.location.pathname
    const requiresFreshSession =
      pathname === '/' ||
      pathname === '/login' ||
      pathname === '/signup' ||
      pathname === '/marketplace' ||
      pathname === '/settings' ||
      pathname === '/onboarding' ||
      pathname === '/messages' ||
      pathname.startsWith('/dashboard') ||
      pathname.startsWith('/messages/')
    if (event.persisted && requiresFreshSession) {
      window.location.reload()
    }
  })
})()`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-NG" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="min-h-dvh bg-paper font-sans text-ink antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <PremiumPageMotion />
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  )
}
