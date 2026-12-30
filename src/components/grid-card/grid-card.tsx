import { useId } from 'react'
import type { GridCardProps } from './types'

/**
 * The card a list page's grid sits in, drawn to lift over the bottom of a
 * `PageBand`. With a `title` it has a heading, a line under it, then the grid,
 * and is a region named by the heading. Without one the grid fills it, and
 * `label` names the region.
 */
export function GridCard({ title, line, label, id, children, className = '' }: GridCardProps) {
  const own = useId()
  const heading = id ?? own
  // `title={flag && 'x'}` must not leave an empty heading and a nameless region.
  const titled = Boolean(title) || title === 0
  return (
    <section
      id={titled ? undefined : id}
      aria-label={titled ? undefined : label}
      aria-labelledby={titled ? heading : undefined}
      className={`flex min-w-0 flex-col gap-3.5 rounded-dialog bg-panel-solid p-[18px] shadow-[0_0_0_1px_var(--line),0_18px_40px_-22px_var(--shadow-menu)] max-sm:p-3 ${className}`}
    >
      {titled && (
        <div className="flex flex-col gap-0.5">
          <h2 id={heading} className="text-body font-extrabold text-ink-strong">
            {title}
          </h2>
          {line != null && <p className="text-ui-xs text-ink-soft tabular-nums">{line}</p>}
        </div>
      )}
      {children}
    </section>
  )
}
