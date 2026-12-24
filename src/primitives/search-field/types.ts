import type { InputHTMLAttributes } from 'react'
export type SearchFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  /** Accessible name of the box. Not shown. */
  label: string
  /** Visual field size; native input size is still forwarded. */
  fieldSize?: 'sm' | 'md' | 'lg'
  /** Classes on the box around the glyph and input; `className` goes to the input. */
  containerClassName?: string
}
