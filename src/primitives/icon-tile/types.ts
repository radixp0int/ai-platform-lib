import type { HTMLAttributes } from 'react'
export type IconTileProps = HTMLAttributes<HTMLSpanElement> & {
  /** Fill, colour and corner of the tile. Defaults to `soft`, a circle. */
  tone?: 'soft' | 'chip' | 'plain' | 'muted' | 'warning' | 'danger'
  /** Width and height in pixels. Defaults to 32. */
  size?: number
}
