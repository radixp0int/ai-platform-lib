import type {
  FieldsetHTMLAttributes,
  HTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  Ref,
} from 'react'

export type FieldProps = HTMLAttributes<HTMLDivElement> & {
  'data-invalid'?: boolean
  'data-disabled'?: boolean
  /**
   * The visible label. It is wired to the control inside with no `id` or
   * `htmlFor` to write. Without it, compose the parts yourself.
   */
  label?: ReactNode
  /** Help shown under the control and read with it. */
  description?: ReactNode
  /**
   * What is wrong. Setting it marks the field invalid, sets `aria-invalid` on
   * the control and announces the message. Leave it out, or empty, when the
   * value is fine.
   */
  error?: ReactNode
  /**
   * Says the field is optional, after its label. `true` reads "Optional"; give
   * a string for other words.
   */
  optional?: boolean | string
  /**
   * An "i" beside the label that explains the field on hover, focus or tap.
   * Needs `label`. Keep it to a sentence: it is supplementary, so anything a
   * person must read belongs in `description`.
   */
  info?: string
  ref?: Ref<HTMLDivElement>
}

export type FieldLabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  ref?: Ref<HTMLLabelElement>
}
export type FieldDescriptionProps = HTMLAttributes<HTMLParagraphElement> & {
  ref?: Ref<HTMLParagraphElement>
}
export type FieldErrorProps = HTMLAttributes<HTMLParagraphElement> & {
  ref?: Ref<HTMLParagraphElement>
}
export type FieldGroupProps = HTMLAttributes<HTMLDivElement> & { ref?: Ref<HTMLDivElement> }
export type FieldSetProps = FieldsetHTMLAttributes<HTMLFieldSetElement> & {
  ref?: Ref<HTMLFieldSetElement>
}
export type FieldLegendProps = HTMLAttributes<HTMLLegendElement> & {
  ref?: Ref<HTMLLegendElement>
}

/**
 * The line a screen reader hears under a counted field, such as "68 characters
 * remaining". `remaining` is negative when the value is over the limit.
 */
export type CountLabel = (remaining: number, max: number) => string

/**
 * A text control that shows how much of its limit is used. The limit is the
 * native `maxLength`, so the browser stops typing at it; the figure counts the
 * way `maxLength` does, so an emoji is two.
 */
export type CountedProps =
  | {
      /** Set with `maxLength` to show the count. */
      showCount?: undefined
      /** Only with `showCount`. */
      countLabel?: undefined
    }
  | {
      /** Shows "12 / 80" under the field. Needs `maxLength`. */
      showCount: true
      /** The most characters the control takes, and the total the count shows. */
      maxLength: number
      /** What a screen reader hears; replace it to translate or reword. */
      countLabel?: CountLabel
    }
