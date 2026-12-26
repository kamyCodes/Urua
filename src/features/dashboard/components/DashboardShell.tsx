'use client'

import { ExternalLink, LayoutDashboard, LogOut, MessageCircle, Package, Settings, Share2, Store } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { Wordmark } from '@/components/Wordmark'
import { signOutAction } from '@/features/auth/actions'
import { initialsFor } from '@/lib/format'
import { getAccent, type AccentKey } from '@/lib/palette'
import { cn } from '@/lib/utils'

interface DashboardShellProps {
  children: ReactNode
  userEmail: string
  unreadMessageCount: number
  storefront: {
    name: string
    slug: string
    accent: AccentKey
    logoUrl: string | null
  }
  siteHost: string
}

const NAV_ITEMS = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard, exact: true },
  { label: 'Messages', href: '/dashboard/messages', icon: MessageCircle, exact: false },
  { label: 'Products', href: '/dashboard/products', icon: Package, exact: false },
  { label: 'Storefront', href: '/dashboard/storefront', icon: Store, exact: false },
  { label: 'Share link', href: '/dashboard/share', icon: Share2, exact: false },
] as const

function isActive(pathname: string, href: string, exact: boolean): boolean {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function DashboardShell({ children, userEmail, unreadMessageCount, storefront, siteHost }: DashboardShellProps) {
  const pathname = usePathname()
  const palette = getAccent(storefront.accent)
  const publicPath = `/s/${storefront.slug}`

  const logo = storefront.logoUrl ? (
    <img
      src={storefront.logoUrl}
      alt=""
      width={44}
      height={44}
      className="h-11 w-11 shrink-0 rounded-full border border-cream/15 object-cover"
    />
  ) : (
    <span
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
      style={{ backgroundColor: palette.base, color: palette.onBase }}
    >
      {initialsFor(storefront.name)}
    </span>
  )

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="brand-dark-surface sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-ink px-5 py-6 text-cream lg:flex">
        <div className="px-2">
          <Wordmark href="/dashboard" tone="light" />
        </div>

        <Link
          href="/dashboard/storefront"
          className="mt-8 flex min-h-[68px] items-center gap-3 rounded-2xl border border-cream/10 bg-cream/[0.06] p-3 transition-colors hover:bg-cream/[0.1]"
        >
          {logo}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-[-0.01em] text-cream">
              {storefront.name}
            </span>
            <span className="mt-0.5 block truncate text-xs text-cream/45">{siteHost}/s/{storefront.slug}</span>
          </span>
        </Link>

        <nav aria-label="Dashboard" className="mt-8">
          <ul className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href, item.exact)
              const Icon = item.icon
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-12 items-center gap-3 rounded-full px-4 text-sm font-semibold tracking-[-0.01em] transition-colors',
                      active
                        ? 'bg-lime text-ink'
                        : 'text-cream/65 hover:bg-cream/[0.07] hover:text-cream',
                    )}
                  >
                    <Icon aria-hidden="true" size={19} strokeWidth={active ? 2.2 : 1.8} />
                    {item.label}
                    {item.href === '/dashboard/messages' && unreadMessageCount > 0 ? (
                      <span className="ml-auto rounded-full bg-lime px-2 py-0.5 text-xs font-bold text-ink">
                        {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                      </span>
                    ) : null}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="mt-auto space-y-3 pt-8">
          <Link
            href="/settings"
            className="flex min-h-12 items-center gap-3 rounded-full px-4 text-sm font-semibold text-cream/65 transition-colors hover:bg-cream/[0.07] hover:text-cream"
          >
            <Settings aria-hidden="true" size={18} />
            Account settings
          </Link>
          <a
            href={publicPath}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost-light w-full"
          >
            <ExternalLink aria-hidden="true" size={17} />
            View shop
          </a>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex min-h-12 w-full items-center gap-2.5 rounded-full px-4 text-sm font-medium text-cream/55 transition-colors hover:bg-cream/[0.07] hover:text-cream"
            >
              <LogOut aria-hidden="true" size={17} />
              Log out
            </button>
          </form>
          <p className="truncate px-4 text-xs text-cream/35" title={userEmail}>
            {userEmail}
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-5 py-3 backdrop-blur-md lg:hidden">
          <Wordmark href="/dashboard" />
          <div className="flex items-center gap-1.5">
            <Link href="/settings" aria-label="Account settings" title="Account settings" className="icon-btn">
              <Settings aria-hidden="true" size={17} />
            </Link>
            <a
              href={publicPath}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline px-4 text-sm"
            >
              <ExternalLink aria-hidden="true" size={16} />
              View shop
            </a>
            <form action={signOutAction}>
              <button type="submit" aria-label="Log out" title="Log out" className="icon-btn">
                <LogOut aria-hidden="true" size={17} />
              </button>
            </form>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl px-5 pb-32 pt-6 sm:px-8 sm:pt-9 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>

      {/* Mobile bottom tabs: four thumb-friendly targets */}
      <nav
        aria-label="Dashboard"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 px-2 pt-1.5 backdrop-blur-md lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href, item.exact)
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className="relative flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-semibold tracking-[-0.005em]"
                >
                  <span
                    className={cn(
                      'flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                      active ? 'bg-ink text-lime' : 'text-muted',
                    )}
                  >
                    <Icon aria-hidden="true" size={19} strokeWidth={active ? 2.2 : 1.8} />
                  </span>
                  <span className={active ? 'text-ink' : 'text-muted'}>{item.label}</span>
                  {item.href === '/dashboard/messages' && unreadMessageCount > 0 ? (
                    <span className="absolute right-2 top-1 rounded-full bg-lime px-1.5 text-[10px] font-bold text-ink">
                      {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                    </span>
                  ) : null}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
