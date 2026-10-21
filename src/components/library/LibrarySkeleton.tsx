import { Skeleton } from '@/components/ui'

export interface LibrarySkeletonProps {
  scope: 'projects' | 'exports'
}

export function LibrarySkeleton({ scope }: LibrarySkeletonProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
      <span className="sr-only">Loading {scope}</span>
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="overflow-hidden rounded-xl border border-line/60 bg-panel/40">
          <Skeleton className="aspect-video w-full rounded-none bg-void/80" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-2.5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}
