import { Skeleton } from '@/components/skeleton'

export default function CategoryLoading() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-6 sm:py-10">
      <Skeleton className="mb-6 h-4 w-40" />
      <Skeleton className="mb-6 h-12 w-56" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-52 rounded-none sm:h-72" />
        ))}
      </div>
    </main>
  )
}
