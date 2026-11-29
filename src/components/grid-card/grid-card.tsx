import { useId } from 'react'
import type { GridCardProps } from './types'

/**
 * The card a list page's grid sits in, drawn to lift over the bottom of a
 * `PageBand`: a heading, a line under it, then the grid. It is a region named
 * by its heading.
 */
export function GridCard({ title, line, id, children, className = '' }: GridCardProps) {
  const own = useId()
  const heading = id ?? own
  return (
    <section
      aria-labelledby={heading}
      className={`flex min-w-0 flex-col gap-3.5 rounded-[14px] bg-panel-solid p-[18px] shadow-[0_0_0_1px_var(--line),0_18px_40px_-22px_var(--shadow-menu)] max-sm:p-3 ${className}`}
    >
      <div className="flex flex-col gap-0.5">
        <h2 id={heading} className="text-[15px] font-extrabold text-ink-strong">
          {title}
        </h2>
        {line != null && <p className="text-[12.5px] text-ink-soft tabular-nums">{line}</p>}
      </div>
      {children}
    </section>
  )
}
