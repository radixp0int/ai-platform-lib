import { pageContainer } from '../../lib/columns'
import { IconTile } from '../../primitives/icon-tile'
import type { PageSectionProps } from './types'

/**
 * A titled stretch of a long page: a heading with a glyph, a line and actions,
 * then the content. It is a region named by its title.
 */
export function PageSection({
  id,
  title,
  description,
  icon,
  actions,
  banded = false,
  children,
  columnClassName = pageContainer,
}: PageSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-4 ${banded ? 'border-y border-line bg-tint/3' : ''}`}
    >
      <div className={`${columnClassName} flex flex-col gap-4 pt-10 pb-11`}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5">
          <div className="flex min-w-0 items-center gap-3">
            {icon != null && (
              <IconTile tone="soft" size={40} aria-hidden="true">
                {icon}
              </IconTile>
            )}
            <div className="flex min-w-0 flex-col">
              <h2
                id={`${id}-title`}
                className="text-lg font-extrabold tracking-tight text-ink-strong"
              >
                {title}
              </h2>
              {description != null && (
                <p className="text-ui-compact text-ink-soft">{description}</p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-3.5">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  )
}
