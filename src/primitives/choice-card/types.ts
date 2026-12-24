import type { ChangeEventHandler, InputHTMLAttributes, ReactNode, Ref } from 'react'

export type ChoiceCardType = 'radio' | 'checkbox'

export type ChoiceCardProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'children' | 'checked' | 'defaultChecked' | 'onChange' | 'size'
> & {
  /** `radio` for one choice of a group, `checkbox` for any number. */
  type: ChoiceCardType
  /** Native form field name. Radio cards with the same name form one group. */
  name: string
  /** Controlled selection state. */
  checked: boolean
  /** The native change event; read `event.target.checked`. */
  onChange: ChangeEventHandler<HTMLInputElement>
  /** The choice's name, and the control's accessible name. */
  label: ReactNode
  /** A line under the label, read as the control's description. */
  description?: ReactNode
  /** Decorative artwork above the label. */
  icon?: ReactNode
  ref?: Ref<HTMLInputElement>
}
