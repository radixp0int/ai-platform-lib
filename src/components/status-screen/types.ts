import type { HTMLAttributes, ReactNode } from 'react'

export type ErrorDetailsLabels = {
  /** The line that opens the raw error. Default "Error details". */
  details: string
  /** Default "Copy details". */
  copy: string
  /** Shown and announced after copying. Default "Copied". */
  copied: string
}

export type StatusScreenProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** The message's headline. */
  title: ReactNode
  /** Under the title: what happened and what carries on. */
  children?: ReactNode
  /** How the title and message are read out: `alert` for a failure, `status` for news or progress. */
  announce?: 'alert' | 'status'
  /** Names a progress line under the message, for something under way: "Signing out". */
  progress?: string
  /** What the reader can do next. */
  actions?: ReactNode
  /** The actions one under another. Default `false`, a row; `true` on a `framed` screen. */
  stacked?: boolean
  /** The raw error, folded away with a button that copies it. */
  details?: string
  /** Wording of the raw-error disclosure. */
  detailsLabels?: Partial<ErrorDetailsLabels>
  /** Drawn on a card, for a page that is only this message. */
  framed?: boolean
  /** Under the card or the actions: who to ask. */
  footer?: ReactNode
  /**
   * Move focus to the title when the screen appears, for a screen that replaces the whole page.
   * Default `false`.
   */
  focusTitle?: boolean
}
