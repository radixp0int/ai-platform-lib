import { useId } from 'react'

/** An id a mask can be found by: React's own, less the characters `url(#…)` can't take. */
export function useGapId(): string {
  return `gap-${useId().replace(/[^\w-]/g, '')}`
}
