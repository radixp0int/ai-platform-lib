import type { Ref, TextareaHTMLAttributes } from 'react'
import type { CountedProps } from '../field'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /**
   * A regular expression the whole value must match, as on an `<input>`. A
   * native textarea ignores `pattern`; this one does not. An empty value always
   * passes (asking for one is `required`, which a plain form checks and a
   * `Wizard` does not), and an expression that is not valid is ignored. Inside a
   * `Field`, `title` is what the field says is wrong, so write it as the message
   * ("Use lower-case words."); without one it says a plain default.
   */
  pattern?: string
  ref?: Ref<HTMLTextAreaElement>
} & CountedProps
