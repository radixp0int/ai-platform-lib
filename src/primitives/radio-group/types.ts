import type { HTMLAttributes, InputHTMLAttributes, Ref } from 'react'

export type RadioGroupOrientation = 'horizontal' | 'vertical'

export type RadioGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** Native form field name, shared by the group's radios. */
  name: string
  /** The chosen item's value, controlled. */
  value?: string
  /** The item chosen at first, uncontrolled. */
  defaultValue?: string
  /** Called with the chosen item's value. */
  onValueChange?: (value: string) => void
  /** A column (`vertical`, the default) or a row. */
  orientation?: RadioGroupOrientation
  /** Disables every item. */
  disabled?: boolean
  ref?: Ref<HTMLDivElement>
}

export type RadioGroupItemProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'name' | 'value' | 'checked' | 'defaultChecked' | 'onChange'
> & {
  /** What the group reports when this one is chosen. */
  value: string
  ref?: Ref<HTMLInputElement>
}
