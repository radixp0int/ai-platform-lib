import { Swatch } from '../chart-kit'
import type { LineKeyProps } from './types'

/** A short line in the series' dash, for a legend or a tooltip row. */
export function LineKey({ className = '', dash = 'solid', color }: LineKeyProps) {
  return <Swatch className={className} shape="line" dash={dash} color={color} />
}
