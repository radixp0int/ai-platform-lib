import type { ReactNode } from 'react'

/** One find match in a code view. The current one is stronger and ringed. */
export function SearchMark({ current, children }: { current: boolean; children: ReactNode }) {
  return (
    <mark
      data-current-search={current || undefined}
      className={`rounded-[2px] text-inherit ${current ? 'bg-brand-solid/35 ring-1 ring-brand-fg' : 'bg-caution/35'}`}
    >
      {children}
    </mark>
  )
}
