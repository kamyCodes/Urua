import { LoadingBrand } from '@/components/LoadingBrand'

export default function DashboardLoading() {
  return (
    <div aria-busy="true">
      <LoadingBrand message="Loading dashboard…" className="loading-brand--compact mb-6" />
      <div className="skeleton h-3 w-24" />
      <div className="skeleton mt-4 h-10 w-56 sm:h-12 sm:w-72" />
      <div className="skeleton mt-3 h-4 w-full max-w-lg" />

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="card p-5 sm:p-6">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton mt-5 h-10 w-20" />
            <div className="skeleton mt-4 h-3 w-32" />
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="skeleton h-80 rounded-3xl" />
        <div className="skeleton h-80 rounded-3xl" />
      </div>
    </div>
  )
}
