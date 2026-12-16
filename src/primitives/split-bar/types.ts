import type { ReactNode } from 'react'

export type SplitBarPart = {
  label: string
  value: number
  /** `accent` (default), `soft` for a fainter accent, `rest` for the grey of what is left over. */
  tone?: 'accent' | 'soft' | 'rest'
  /** The narrowest the part is drawn, in percent, so a sliver stays visible. */
  min?: number
}

export type SplitBarProps = {
  /** Left to right. */
  parts: SplitBarPart[]
  /** A value as the legend writes it. Defaults to `en-US` digits. */
  format?: (value: number) => string
  /** Said in the legend's place when no part is above zero. Default `No data to show`. */
  empty?: ReactNode
  className?: string
}
