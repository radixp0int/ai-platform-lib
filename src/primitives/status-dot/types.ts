import type { HTMLAttributes } from 'react'
export type StatusDotProps = HTMLAttributes<HTMLSpanElement> & {
  /** Width and height in pixels. Left out, the class sizes apply. */
  size?: number
}
