export type SplitBarPart = {
  label: string
  value: number
  /** `accent` (default), `soft` for a fainter accent, `rest` for the neutral line colour. */
  tone?: 'accent' | 'soft' | 'rest'
  /** The narrowest the part is drawn, in percent, so a sliver stays visible. */
  min?: number
}

export type SplitBarProps = {
  /** Left to right. */
  parts: SplitBarPart[]
  /** A value as the legend writes it. Defaults to `en-US` digits. */
  format?: (value: number) => string
  className?: string
}
