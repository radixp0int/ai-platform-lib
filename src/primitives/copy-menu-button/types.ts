import type { IconButtonProps } from '../icon-button'
import type { PopoverAlign } from '../popover'

export type CopyChoice = {
  /** The menu item's words. Also tells the choices apart, so no two alike. */
  label: string
  /** A quieter second line: what this copy holds. */
  hint?: string
  /** Exactly what lands on the clipboard. */
  text: string
}

export type CopyMenuButtonProps = Omit<IconButtonProps, 'children' | 'onClick' | 'ref'> & {
  /** The things that can be copied, one menu item each. */
  choices: CopyChoice[]
  /** Accessible name of the button and its menu. Defaults to "Copy". */
  label?: string
  /** Announced, and used as the name while confirming. Defaults to "Copied". */
  copiedLabel?: string
  /** How long the confirmation holds, in ms. */
  holdMs?: number
  /** Width and height of the glyph in pixels. Defaults to 15. */
  iconSize?: number
  /** Where the menu sits against the button. Defaults to `start`, below it. */
  menuAlign?: PopoverAlign
  /** Menu width in pixels. */
  menuWidth?: number
  /** Called with the chosen text and its choice after each copy. */
  onCopied?: (text: string, choice: CopyChoice) => void
}
