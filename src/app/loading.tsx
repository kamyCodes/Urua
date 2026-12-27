import { LoadingBrand } from '@/components/LoadingBrand'

export default function Loading() {
  return (
    <main id="main" className="loading-screen flex min-h-dvh items-center justify-center">
      <LoadingBrand message="Getting Urua ready…" />
    </main>
  )
}
