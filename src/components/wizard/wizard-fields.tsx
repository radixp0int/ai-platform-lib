import type { ReactNode } from 'react'

/**
 * A step's fields in a grid: two columns while the card has room for them, one when it
 * is narrow, as on a compact page or a phone. The card decides, not the window, so the
 * same step reads well in a full or a compact `PageBand`. Give a child that should take
 * the whole row, such as a group of choice cards or a table, `className="col-span-full"`.
 */
export function WizardFields({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`grid gap-x-6 gap-y-5 @4xl:grid-cols-2 ${className}`}>{children}</div>
}
