import type { Ref, TextareaHTMLAttributes } from 'react'
import type { CountedProps } from '../field'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  ref?: Ref<HTMLTextAreaElement>
} & CountedProps
