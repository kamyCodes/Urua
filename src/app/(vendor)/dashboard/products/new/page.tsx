import type { Metadata } from 'next'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ProductForm } from '@/features/products/components/ProductForm'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'

export const metadata: Metadata = {
  title: 'Add a product',
}

export default async function NewProductPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/dashboard/products/new')

  const shop = await getStorefrontForOwner(user.id)
  if (!shop) redirect('/onboarding')

  return (
    <div>
      <Link
        href="/dashboard/products"
        className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
      >
        <ChevronLeft aria-hidden="true" size={17} />
        Products
      </Link>
      <h1 className="display mt-2 text-[2.05rem] sm:text-[2.5rem]">Add a product</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
        Good photos sell the piece. Add up to six, pick a cover, and set your price in naira.
      </p>

      <div className="mt-7">
        <ProductForm mode="create" userId={user.id} />
      </div>
    </div>
  )
}
