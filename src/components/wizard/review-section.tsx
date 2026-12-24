import type { ReactNode } from 'react'
import { Button } from '../../primitives/button'
import { DescriptionList } from '../../primitives/description-list'

/** The frame a Review step puts its sections in: one bordered card, a hairline between them. */
export function ReviewSections({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`divide-y divide-line rounded-surface border border-line ${className}`}>
      {children}
    </div>
  )
}

type ReviewSectionProps = ({
  /** Heading of the section: usually the step's name. */
  title: ReactNode
  /** Name for the Edit button, which names the section: "Edit connection". */
  editLabel: string
  /** Takes the person back to the step that holds these answers. */
  onEdit: () => void
} & (
  | {
      /** Label and value pairs, for plain answers. */
      rows: readonly (readonly [string, ReactNode])[]
      children?: never
    }
  | {
      /** Anything else, such as a list of items or a preview of what was entered. */
      children: ReactNode
      /** Not with `children`. */
      rows?: never
    }
)) & { className?: string }

/** One step's answers on the Review step, with an Edit button that goes back to that step. */
export function ReviewSection({
  className = '',
  title,
  rows,
  children,
  editLabel,
  onEdit,
}: ReviewSectionProps) {
  return (
    <section className={`flex items-start justify-between gap-3 px-4 py-3.5 ${className}`}>
      <div className="min-w-0 flex-1">
        <h3 className="mb-1.5 text-label font-extrabold tracking-wider text-ink-soft uppercase">
          {title}
        </h3>
        {rows ? <DescriptionList rows={rows} className="min-w-0 wrap-anywhere" /> : children}
      </div>
      <Button size="sm" variant="ghost" aria-label={editLabel} onClick={onEdit}>
        Edit
      </Button>
    </section>
  )
}
