import type { HTMLAttributes, MouseEventHandler, ReactNode } from 'react'

/**
 * Semantic tones are named for what they mean, never for where they are used.
 * A tone called `active` or `draft` is one domain's vocabulary borrowed into a
 * primitive — the next table along has `settled` and `reconciling`.
 *
 * The literal colour tones are for cases where colour itself is the caller's
 * data. They use Pill-specific theme tokens rather than introducing general
 * green/yellow ramps for unrelated components.
 */
export type PillTone =
  'brand' | 'neutral' | 'success' | 'warning' | 'danger' | 'green' | 'orange' | 'yellow' | 'red'

/**
 * `soft` is a tinted fill, `outline` a hairline on nothing.
 *
 * Use `outline` where pills sit on an already-tinted surface — a selected row,
 * a caution banner — and the soft fills stop separating from it. Both carry a
 * border so a mixed row keeps one baseline. Semantic soft tones use a
 * transparent border; the literal colour tones keep the coloured hairline
 * shown in the chip palette.
 */
export type PillVariant = 'soft' | 'outline'
export type PillSize = 'sm' | 'md' | 'lg'

type PillBaseProps = Omit<HTMLAttributes<HTMLSpanElement>, 'onClick'> & {
  /** What the pill means, or its literal colour. Defaults to `neutral`. */
  tone?: PillTone
  /** Tinted fill (`soft`, the default) or `outline`. */
  variant?: PillVariant
  /** Height and text size. Defaults to `md`. */
  size?: PillSize
  /** A leading dot, for scanning a dense column. Decoration, not a channel. */
  dot?: boolean
  /** A decorative leading glyph. The visible pill label carries its meaning. */
  icon?: ReactNode
  /**
   * The old name of `icon`.
   * @deprecated Renamed to `icon`. Goes after one release.
   */
  leadingIcon?: ReactNode
  /** A leading identity mark. Usually an `Avatar` with no click action of its own. */
  avatar?: ReactNode
  children: ReactNode
}

type ActionablePillProps = {
  /** Makes the entire pill a native button. Mutually exclusive with `onRemove`. */
  onClick: MouseEventHandler<HTMLButtonElement>
  /** Not on a pill that is itself a button. */
  onRemove?: never
  /** Only with `onRemove`. */
  removeLabel?: never
  /** Not on a pill that is itself a button. */
  onClose?: never
  /** Not on a pill that is itself a button. */
  closeLabel?: never
}

type DismissiblePillProps = {
  /** Not on a pill that has a remove button. */
  onClick?: never
  /** Adds a trailing remove button. */
  onRemove?: MouseEventHandler<HTMLButtonElement>
  /** Accessible name for the remove button. Inferred from string children when omitted. */
  removeLabel?: string
  /**
   * The old name of `onRemove`.
   * @deprecated Renamed to `onRemove`. Goes after one release.
   */
  onClose?: MouseEventHandler<HTMLButtonElement>
  /**
   * The old name of `removeLabel`.
   * @deprecated Renamed to `removeLabel`. Goes after one release.
   */
  closeLabel?: string
}

export type PillProps = PillBaseProps & (ActionablePillProps | DismissiblePillProps)
