import { Swatch } from '../chart-kit'
import type { LineKeyProps } from './types'

/** A short line in the series' dash, for a legend or a tooltip row. */
export function LineKey({ dash = 'solid', color }: LineKeyProps) {
  return <Swatch shape="line" dash={dash} color={color} />
}
