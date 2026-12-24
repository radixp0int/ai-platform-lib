import type { HTMLAttributes } from 'react'
import type { PageWindowOptions } from './pageWindow'

export type PaginationLabels = {
  label?: string
  rows: string
  previous: string
  next: string
  /** `(from, to, total)` → "41–50 of 1,284". */
  range: (from: number, to: number, total: number) => string
  page: (n: number) => string
}

export type PaginationProps = Omit<HTMLAttributes<HTMLElement>, 'onChange'> &
  PageWindowOptions & {
    /** 1-based, as everywhere in the paging model. */
    page: number
    /** Rows per page. */
    size: number
    /** Rows across all pages. */
    totalElements: number
    /** Number of pages. */
    totalPages: number
    /** 1-based index of the first row on this page. Derived when absent. */
    offset?: number
    /** Rows on this page. Derived when absent. */
    elements?: number
    /** The choices in the rows-per-page control. */
    sizeOptions?: number[]
    /** Called with the 1-based page to show. */
    onPageChange: (page: number) => void
    /** Omit to hide the rows-per-page control entirely. */
    onSizeChange?: (size: number) => void
    /** Drops the numbered rail, leaving the readout and Prev/Next. */
    compact?: boolean
    /** Dims the controls without unmounting them, while a page is in flight. */
    busy?: boolean
    /** Wording. Any left out keeps the library's. */
    labels?: Partial<PaginationLabels>
  }
