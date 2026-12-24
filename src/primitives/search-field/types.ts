import type { InputHTMLAttributes } from 'react'
export type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  /** Accessible name of the box. Not shown. */
  label: string
  /** Height of the box. Defaults to `lg`. */
  size?: 'sm' | 'md' | 'lg'
  /**
   * The old name of `size`.
   * @deprecated Renamed to `size`. Goes after one release.
   */
  fieldSize?: 'sm' | 'md' | 'lg'
  /** Classes on the box around the glyph and input; `className` goes to the input. */
  containerClassName?: string
}
