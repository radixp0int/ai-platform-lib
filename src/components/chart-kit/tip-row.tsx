import type { ReactNode } from 'react'
import { Swatch } from './swatch'
import type { TipRowProps } from './types'

/** A tooltip's first line: what the tooltip is about. */
export function TipTitle({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return <div className={`font-bold text-ink-strong ${className}`}>{children}</div>
}

/** A tooltip row: a name, with its mark, and its value at the far side. */
export function TipRow({ className = '', name, value, swatch, strong = false }: TipRowProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${strong ? 'font-bold text-ink-strong' : ''} ${className}`}
    >
      <span className={`flex min-w-0 items-center gap-1.5 ${strong ? '' : 'text-ink-soft'}`}>
        {swatch && <Swatch size="sm" {...swatch} />}
        {name}
      </span>
      <b className="max-w-2/3 shrink-0 text-right font-bold text-ink-strong tabular-nums">
        {value}
      </b>
    </div>
  )
}
