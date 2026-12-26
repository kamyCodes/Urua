import { LoadingBrand } from '@/components/LoadingBrand'

export default function Loading() {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center px-5 py-16">
      <LoadingBrand message="Loading Urua…" />
    </main>
  )
}
