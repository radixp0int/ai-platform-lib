import type { ReactNode } from 'react'
export type RecordListProps<T> = {
  /** The records, in order. */
  items: readonly T[]
  /** The column headings. */
  columns: readonly ReactNode[]
  /** Classes on the heading row: give it the same grid as the rows. */
  headerClassName: string
  className?: string
  /** A stable key for each record. */
  getKey: (item: T) => string
  /** Draws one record's row. */
  renderRow: (item: T, index: number) => ReactNode
  /** Shown under the headings when there are no records. */
  empty?: ReactNode
}
