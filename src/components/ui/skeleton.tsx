import { cn } from '@/lib/utils'

export interface SkeletonProps {
  className?: string
}

/** Decorative loading block; the surrounding region carries `aria-busy`. */
export function Skeleton({ className }: SkeletonProps) {
  return <div aria-hidden className={cn('animate-pulse rounded-md bg-line/70', className)} />
}
