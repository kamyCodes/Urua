import type { Metadata } from 'next'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { z } from 'zod'
import { ProductForm } from '@/features/products/components/ProductForm'
import { getCurrentUser } from '@/lib/auth'
import { getVendorProduct } from '@/lib/data/products'
import { getStorefrontForOwner } from '@/lib/data/storefronts'

export const metadata: Metadata = {
  title: 'Edit product',
}

interface EditProductPageProps {
  params: Promise<{ id: string }>
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params

  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/dashboard/products/${id}`)}`)

  const shop = await getStorefrontForOwner(user.id)
  if (!shop) redirect('/onboarding')

  // Reject malformed ids before they reach Postgres, which would throw a cast error.
  if (!z.string().uuid().safeParse(id).success) notFound()

  const product = await getVendorProduct(shop.id, id)
  if (!product) notFound()

  return (
    <div>
      <Link
        href="/dashboard/products"
        className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
      >
        <ChevronLeft aria-hidden="true" size={17} />
        Products
      </Link>
      <h1 className="display mt-2 text-[2.05rem] sm:text-[2.5rem]">Edit product</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
        Update photos, price or availability. Changes go live when you save.
      </p>

      <div className="mt-7">
        <ProductForm
          mode="update"
          userId={user.id}
          productId={product.id}
          initial={{
            name: product.name,
            category: product.category,
            price: product.priceNaira,
            description: product.description,
            inStock: product.inStock,
            images: product.images,
          }}
        />
      </div>
    </div>
  )
}
