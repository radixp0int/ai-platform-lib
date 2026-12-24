import type { ReactNode, Ref } from 'react'

export type SelectSize = 'sm' | 'md'

export type SelectValue = string | number

export type SelectOption = {
  value: SelectValue
  label: ReactNode
  disabled?: boolean
  /**
   * Options sharing a group sit together under its name, in the order the
   * groups first appear.
   */
  group?: string
  /** What type-ahead matches when `label` is not plain text. */
  textValue?: string
}

/** Something to do instead of choosing — "New client", "Import clients". */
export type SelectAction = {
  label: ReactNode
  /** Defaults to a plus. `null` for none. */
  icon?: ReactNode
  onSelect: () => void
  disabled?: boolean
}

type Labelled =
  | {
      /**
       * A visible label above the box. Leave it out to label the select from
       * outside — `FieldLabel` with `htmlFor`, `aria-label` or
       * `aria-labelledby`.
       */
      label: ReactNode
      /** A link button at the end of the label's line. Needs `label`. */
      action?: SelectAction
    }
  | {
      /** Without a visible label there is no line for an `action` either. */
      label?: undefined
      /** Needs `label`. */
      action?: never
    }

export type SelectProps = Labelled & {
  /** The choices, in order. */
  options: SelectOption[]
  /** Controlled value. `null` shows the placeholder. */
  value?: SelectValue | null
  /** Value chosen at first, uncontrolled. */
  defaultValue?: SelectValue | null
  /** Called with the chosen option's own value, number or string. */
  onValueChange?: (value: SelectValue) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (value: SelectValue) => void
  /** Shown in the box while nothing is chosen. */
  placeholder?: ReactNode
  /** The last row of the open list, under a rule. */
  listAction?: SelectAction
  /** Shown in the open list when there are no options. */
  empty?: ReactNode
  /**
   * The old name of `empty`.
   * @deprecated Renamed to `empty`. Goes after one release.
   */
  emptyLabel?: ReactNode
  /** Height of the box. Defaults to `md`. */
  size?: SelectSize
  /** The box cannot be opened. */
  disabled?: boolean
  /** Submits the value with a surrounding form, through a hidden input. */
  name?: string
  /** Marks the choice as required for a surrounding form. */
  required?: boolean
  id?: string
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  ref?: Ref<HTMLButtonElement>
}
