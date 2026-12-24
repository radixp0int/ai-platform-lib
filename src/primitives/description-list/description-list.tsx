import type { DescriptionListProps } from './types'
/** Pairs of term and value, as a `dl`. */
export function DescriptionList({
  rows,
  className = '',
  rowClassName = 'contents',
  termClassName = 'text-ui-xs leading-5 text-ink-soft',
  detailClassName = 'text-ui-sm leading-5 font-medium text-ink-strong',
}: DescriptionListProps) {
  return (
    <dl className={className}>
      {rows.map(([term, detail]) => (
        <div key={term} className={rowClassName}>
          <dt className={termClassName}>{term}</dt>
          <dd className={detailClassName}>{detail}</dd>
        </div>
      ))}
    </dl>
  )
}
