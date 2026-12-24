import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

export type SliderProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'size' | 'value' | 'defaultValue' | 'onChange'
> & {
  /** The position, controlled. */
  value?: number
  /** The position at first, uncontrolled. */
  defaultValue?: number
  /** Called with the new number as the thumb moves. */
  onValueChange?: (value: number) => void
  /** Shows the number beside the track. Defaults to `true`. */
  showValue?: boolean
  /** How the number reads. */
  formatValue?: (value: number) => ReactNode
  ref?: Ref<HTMLInputElement>
}
