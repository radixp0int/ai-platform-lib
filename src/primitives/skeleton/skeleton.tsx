import type { SkeletonProps } from './types'
/** A pulsing placeholder for something loading. Size it with `className`. */
export function Skeleton({ className = '', ...rest }: SkeletonProps) {
  return <span className={`block animate-pulse rounded bg-tint/12 ${className}`} {...rest} />
}
