import type { ReactNode } from 'react'
import type { Source } from '../../engine/types'

/**
 * How large the label is set. `md` is the default: 12px, or 11px in the
 * compact density. `sm` steps down one (11px, 10px), `lg` steps up to 14px
 * (13px compact). The default icon scales with it.
 */
export type SourceStripLabelSize = 'sm' | 'md' | 'lg'

/** The line above the source pills. Every field is optional. */
export type SourceStripLabel = {
  /**
   * The words — text, or any node. Shown exactly as passed, so the punctuation
   * is yours (`Sources:`, `References`, a translation). Defaults to
   * `Citations:` once a label is asked for. Pass `null`, `false` or `''` to
   * leave the label out: the icon goes with it and the strip renders as it
   * always did.
   */
  text?: ReactNode
  /**
   * The small icon before the text — decorative, so it is hidden from screen
   * readers. Left out, there is none and the text stands alone. Pass `true` for
   * the library's `DocumentIcon`, which scales with `size`, or an icon of your
   * own, drawn at the size you give it.
   */
  icon?: ReactNode
  /** Sets the text in bold (700) rather than the default semibold (600). */
  bold?: boolean
  /** Defaults to `md`. */
  size?: SourceStripLabelSize
}

export type SourceStripProps = {
  className?: string
  /** The sources an answer used. */
  sources: Source[]
  /** Called with the id of the pressed source. */
  onCite: (id: number) => void
  /**
   * The label above the pills. Left out, or `null` or `false`, there is none:
   * the strip is just the pills. Pass an object to show one: `{}` is the words
   * `Citations:`, and `{ text, icon, bold, size }` changes those or adds an
   * icon.
   */
  label?: SourceStripLabel | null | false
}
