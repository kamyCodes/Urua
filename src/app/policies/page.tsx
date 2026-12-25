import type { Metadata } from 'next'
import Link from 'next/link'
import { Wordmark } from '@/components/Wordmark'

export const metadata: Metadata = {
  title: 'Privacy and selling policies',
  description: 'How Urua handles storefronts, customer conversations, and transactions.',
}

const sections = [
  {
    title: 'Who is responsible for a sale?',
    body: 'Urua provides storefront pages and tools for customers to contact vendors. Vendors are responsible for accurate prices, stock, product descriptions, delivery or pickup arrangements, payment, refunds, and order fulfilment. Urua does not process payments or take orders on a vendor’s behalf.',
  },
  {
    title: 'Customer conversations',
    body: 'In-app messages are visible to the customer who sent them and the shop they contacted. When a customer starts a chat, their account email is shared with that shop so it can identify the inquiry. Customers can separately opt in to email alerts when the shop replies. Do not send passwords, payment-card information, or other sensitive details in chat.',
  },
  {
    title: 'Information Urua stores',
    body: 'Account details, shop and product information, uploaded images, and in-app messages are stored to operate the service. Anonymous storefront analytics count views and WhatsApp taps. Urua does not use those analytics to store a visitor’s raw IP address or user agent.',
  },
  {
    title: 'Email and service providers',
    body: 'When enabled, chat reply and support emails are sent through Resend. Authentication, database, and image storage services are provided by Supabase. These providers process information needed to deliver their services.',
  },
  {
    title: 'Respectful use and reports',
    body: 'Do not use Urua to publish unlawful, misleading, abusive, or infringing content, or to send spam. Customers can report a shop or conversation to Urua support. Reports are stored for review; Urua may restrict content or accounts that violate these expectations.',
  },
  {
    title: 'Keep information current',
    body: 'Vendors should keep product prices, stock, service areas, and delivery details accurate. Customers should confirm final price, availability, delivery, and payment arrangements directly with the vendor before purchasing.',
  },
]

export default function PoliciesPage() {
  return (
    <main id="main" className="mx-auto min-h-dvh max-w-3xl px-5 py-7 sm:px-8">
      <Wordmark href="/" />
      <p className="eyebrow mt-12 text-muted">Urua policies</p>
      <h1 className="display mt-3 text-[2.4rem] sm:text-[3rem]">Clear expectations.</h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
        A plain-language overview of how shops, customers, messages, and data work on Urua.
      </p>
      <div className="mt-9 space-y-4">
        {sections.map((section) => (
          <section key={section.title} className="card p-5 sm:p-7">
            <h2 className="text-base font-semibold">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{section.body}</p>
          </section>
        ))}
      </div>
      <p className="mt-7 text-xs leading-relaxed text-muted">
        This summary explains current product behavior and is not legal advice. Contact Urua support for questions.
      </p>
      <Link href="/" className="mt-5 inline-flex min-h-12 items-center text-sm font-semibold underline underline-offset-4">
        Back to Urua
      </Link>
    </main>
  )
}
