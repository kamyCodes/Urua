import type { ReactNode } from 'react'
import { Wordmark } from '@/components/Wordmark'

const STEPS = [
  { number: '01', title: 'Add your pieces', copy: 'Photos, prices and a short note for each one.' },
  { number: '02', title: 'Share one link', copy: 'Post it on your WhatsApp Status and in groups.' },
  { number: '03', title: 'Chat and sell', copy: 'Customers message you in Urua or WhatsApp.' },
]

const CUSTOMER_STEPS = [
  { number: '01', title: 'Find local shops', copy: 'Browse independent vendors and makers.' },
  { number: '02', title: 'See the products', copy: 'Check photos, prices and shop details.' },
  { number: '03', title: 'Start a conversation', copy: 'Ask the seller about payment and delivery.' },
]

const GENERAL_STEPS = [
  { number: '01', title: 'Explore local shops', copy: 'Browse independent vendors and makers.' },
  { number: '02', title: 'Choose your next step', copy: 'Message a seller or set up your own shop.' },
  { number: '03', title: 'Keep it in one place', copy: 'Return to your marketplace or storefront anytime.' },
]

/** Shared split-screen frame for log in and sign up. */
export function AuthShell({
  children,
  audience = 'vendor',
}: {
  children: ReactNode
  audience?: 'vendor' | 'customer' | 'general'
}) {
  const isCustomer = audience === 'customer'
  const isGeneral = audience === 'general'
  const steps = isCustomer ? CUSTOMER_STEPS : isGeneral ? GENERAL_STEPS : STEPS

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="brand-dark-surface relative flex flex-col overflow-hidden bg-ink px-6 pb-8 pt-4 text-cream sm:px-10 lg:sticky lg:top-0 lg:h-dvh lg:justify-between lg:px-14 lg:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/3 hidden h-80 w-80 rounded-full border-[46px] border-lime/10 lg:block"
        />
        <div className="relative">
          <Wordmark href={isCustomer ? '/marketplace' : '/'} tone="light" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/60 lg:hidden">
            {isCustomer
              ? 'Discover local shops, browse products and keep conversations in one place.'
              : isGeneral
                ? 'Shop local or open your own storefront with Urua.'
                : 'One link for your shop. Open long after your Status is gone.'}
          </p>

          <div className="mt-20 hidden lg:block">
            <p className="eyebrow flex items-center gap-2 text-lime">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-lime" />
              {isCustomer ? 'For curious local shoppers' : isGeneral ? 'For shops and shoppers' : 'For vendors who sell on WhatsApp'}
            </p>
            <h2 className="display mt-5 max-w-[13ch] text-[3.4rem] text-cream xl:text-[4rem]">
              {isCustomer
                ? 'Find your next favourite local shop.'
                : isGeneral
                  ? 'Local shopping, made simpler.'
                  : 'One link. Open for business, always.'}
            </h2>
            <p className="mt-6 max-w-sm text-base leading-relaxed text-cream/65">
              {isCustomer
                ? 'Browse products from independent vendors, then message a seller to ask about availability and delivery.'
                : isGeneral
                  ? 'Browse independent shops or create a storefront you can share anywhere.'
                  : 'Set up your shop in a few minutes. Add your pieces, share one link, and let customers start the chat for you.'}
            </p>
          </div>
        </div>

        <div className="relative mt-10 hidden lg:block">
          <div className="rounded-[28px] border border-cream/10 bg-cream/[0.06] p-2 backdrop-blur-sm">
            <div className="rounded-[22px] bg-ink-soft p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-cream/45">
                    {isCustomer ? 'Your Urua inbox' : isGeneral ? 'One Urua account' : 'Your shop link'}
                  </p>
                  <p className="mt-1.5 text-lg font-semibold tracking-[-0.02em] text-cream">
                    {isCustomer
                      ? 'Your conversations'
                      : isGeneral
                        ? 'Shop, sell and chat'
                        : <>urua.shop/s/<span className="text-lime">your-shop</span></>}
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime text-ink">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                </span>
              </div>
              <ul className="mt-5 space-y-3.5 border-t border-cream/10 pt-5">
                {steps.map((step) => (
                  <li key={step.number} className="flex items-start gap-3.5">
                    <span className="mt-0.5 text-xs font-semibold tabular-nums text-lime">{step.number}</span>
                    <div>
                      <p className="text-sm font-semibold text-cream">{step.title}</p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-cream/55">{step.copy}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-5 text-xs text-cream/40">
            {isCustomer ? 'Browse freely. Sign in when you want to chat.' : 'Free to start. No card needed.'}
          </p>
        </div>
      </aside>

      <main id="main" className="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-10 lg:px-16 lg:py-12">
        <div className="mx-auto w-full max-w-[430px]">{children}</div>
      </main>
    </div>
  )
}
