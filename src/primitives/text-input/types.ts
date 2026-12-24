import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import type { CountedProps } from '../field'

export type TextInputSize = 'sm' | 'md' | 'lg'

// `prefix` is a real (global) HTML attribute typed as string, so it has to be
// dropped before ours is declared — otherwise the two intersect into
// `string & ReactNode` and no element is assignable to it.
type TextInputBaseProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> & {
  /** Height of the field. Defaults to `md`. */
  size?: TextInputSize
  /** Inset keeps the focus indicator inside clipped/scrolling containers. */
  focusRing?: 'outer' | 'inset'
  /** Leading glyph inside the field. */
  icon?: ReactNode
  /** Chips, a scope button — anything rendered before the text cursor. */
  prefix?: ReactNode
  /** A `⌘K` hint, a unit — rendered after the field. */
  suffix?: ReactNode
  /**
   * A regular expression the whole value must match. A value that does not match
   * marks the field invalid once the person has left it, and a `Wizard` will not
   * move on from a step while it is unmet. An empty value always passes: asking
   * for one is `required`, which a plain form checks and a `Wizard` does not.
   * Inside a `Field`, `title` is what the field says is wrong, so write it as the
   * message ("Use three capital letters."); without one it says a plain default.
   */
  pattern?: string
  ref?: Ref<HTMLInputElement>
}

/**
 * A valid field carries a textual message as well as a visual mark. Colour
 * alone must never be the only way the state is communicated.
 */
type TextInputValidationProps =
  | {
      /** Only `valid` is drawn here. For an error, give `Field` an `error`. */
      validationState?: undefined
      /** Only with `validationState`. */
      validationMessage?: never
      /** Only with `validationState`. */
      validationIcon?: never
    }
  | {
      /** Draws the field as checked and valid. */
      validationState: 'valid'
      /** Announced when validity changes and included in the input description. */
      validationMessage: string
      /** Custom trailing mark, or `false` to omit the default check. */
      validationIcon?: ReactNode | false
    }

/** A clear button must always have a caller-provided accessible name. */
type TextInputClearProps =
  | {
      /** Given, a clear button shows and calls this. Needs `clearLabel`. */
      onClear?: undefined
      /** Accessible name of the clear button. */
      clearLabel?: never
    }
  | {
      /** Given, a clear button shows and calls this. Needs `clearLabel`. */
      onClear: () => void
      /** Accessible name of the clear button. */
      clearLabel: string
    }

export type TextInputProps = TextInputBaseProps &
  TextInputClearProps &
  TextInputValidationProps &
  CountedProps
