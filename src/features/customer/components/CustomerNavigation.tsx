'use client'

import { Compass, MessageCircle, Settings } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
  { label: 'Marketplace', href: '/marketplace', icon: Compass },
  { label: 'Messages', href: '/messages', icon: MessageCircle },
  { label: 'Settings', href: '/settings', icon: Settings },
] as const

export function CustomerNavigation({ unreadCount }: { unreadCount: number }) {
  const pathname = usePathname()

  return (
    <>
      <nav aria-label="Customer navigation" className="hidden items-center gap-2 md:flex">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href !== '/marketplace' && pathname.startsWith(`${href}/`))
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold ${
                active ? 'bg-ink text-cream' : 'text-muted hover:bg-paper-deep hover:text-ink'
              }`}
            >
              <Icon aria-hidden="true" size={17} />
              {label}
              {href === '/messages' && unreadCount > 0 ? (
                <span className="rounded-full bg-lime px-1.5 py-0.5 text-[11px] font-bold text-ink">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </Link>
          )
        })}
      </nav>

      <nav
        aria-label="Customer navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 px-2 pt-1.5 backdrop-blur-md md:hidden"
      >
        <ul className="grid grid-cols-3">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const active = pathname === href || (href !== '/marketplace' && pathname.startsWith(`${href}/`))
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className="relative flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-semibold"
                >
                  <span className={`flex h-8 w-12 items-center justify-center rounded-full ${active ? 'bg-ink text-lime' : 'text-muted'}`}>
                    <Icon aria-hidden="true" size={19} />
                  </span>
                  <span className={active ? 'text-ink' : 'text-muted'}>{label}</span>
                  {href === '/messages' && unreadCount > 0 ? (
                    <span className="absolute right-1/4 top-1 rounded-full bg-lime px-1.5 text-[10px] font-bold text-ink">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  ) : null}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )
}
