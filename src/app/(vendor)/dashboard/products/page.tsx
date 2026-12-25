import type { Metadata } from 'next'
import { Package, Plus } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PageHeader } from '@/components/PageHeader'
import { ProductList } from '@/features/products/components/ProductList'
import { getCurrentUser } from '@/lib/auth'
import { listVendorProducts } from '@/lib/data/products'
import { getStorefrontForOwner } from '@/lib/data/storefronts'

export const metadata: Metadata = {
  title: 'Products',
}

interface ProductsPageProps {
  searchParams: Promise<{ saved?: string }>
}

function EmptyProducts() {
  return (
    <div className="card mt-7 overflow-hidden">
      <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-paper text-ink">
            <Package aria-hidden="true" size={21} />
          </span>
          <h2 className="display mt-5 text-[2rem] sm:text-[2.4rem]">No products yet.</h2>
          <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
            Add your first piece with a clear photo, a price in naira and a short note. It takes about a minute.
          </p>
          <Link href="/dashboard/products/new" className="btn btn-primary mt-6">
            <Plus aria-hidden="true" size={18} />
            Add your first product
          </Link>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Tip: natural light and a plain background make accessories stand out.
          </p>
        </div>

        <div className="relative mx-auto hidden h-64 w-60 lg:block" aria-hidden="true">
          <div className="absolute left-0 top-7 h-48 w-36 -rotate-6 rounded-[24px] bg-paper-deep p-3 shadow-card">
            <div className="h-28 rounded-[16px] bg-cream/70" />
            <div className="mt-3.5 h-2.5 w-3/4 rounded-full bg-cream/90" />
            <div className="mt-2 h-2.5 w-2/5 rounded-full bg-cream/70" />
          </div>
          <div className="absolute right-0 top-0 h-52 w-36 rotate-6 rounded-[24px] bg-lime p-3 shadow-card">
            <div className="h-28 rounded-[16px] bg-cream/55" />
            <div className="mt-3.5 h-2.5 w-3/4 rounded-full bg-ink/20" />
            <div className="mt-2 h-2.5 w-2/5 rounded-full bg-ink/15" />
          </div>
          <div className="absolute bottom-0 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-ink text-lime shadow-float">
            <Plus size={20} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/dashboard/products')

  const shop = await getStorefrontForOwner(user.id)
  if (!shop) redirect('/onboarding')

  const [products, params] = await Promise.all([listVendorProducts(shop.id), searchParams])

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue"
        title="Your products"
        description="Add new pieces, update prices, or hide items that are not ready to sell."
        actions={
          <Link href="/dashboard/products/new" className="btn btn-primary">
            <Plus aria-hidden="true" size={18} />
            Add product
          </Link>
        }
      />

      {params.saved === '1' ? (
        <div
          role="status"
          className="mt-6 rounded-2xl border border-success/15 bg-success-soft px-4 py-3.5 text-sm font-medium text-success"
        >
          Product saved. Your shop is up to date.
        </div>
      ) : null}

      {products.length === 0 ? (
        <EmptyProducts />
      ) : (
        <div className="mt-7">
          <ProductList products={products} />
        </div>
      )}
    </div>
  )
}
