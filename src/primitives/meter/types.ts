import type { ReactNode } from 'react'

export type MeterProps = {
  value: number
  max: number
  /** The words above the bar. Default "412 of 500". */
  format?: (value: number, max: number) => ReactNode
  /** The share of `max` from which `note` shows. Default 0.9. */
  warnAt?: number
  /** Said after the figures once the share reaches `warnAt`: "nearly full". */
  note?: ReactNode
  className?: string
}
