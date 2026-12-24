import type { ReactNode } from 'react'

export type ResumeItem = {
  id: string
  title: string
  /** A line under the title: what was left to do. */
  sub?: string
  href: string
  /** When it was last used: "09:14", "Yesterday". */
  when?: string
}

export type ResumeListProps = {
  className?: string
  /** The chats to offer, in order. */
  items: ResumeItem[]
  /** Default "Pick up where you left off". */
  heading?: string
  /** The glyph before each row. Default the assistant's avatar. */
  icon?: (item: ResumeItem) => ReactNode
  /**
   * Fills the room it is given in a column, and shows only the first rows that
   * fit whole — none, and no heading, when not even one does. For a page that
   * should not scroll, such as a new chat. It keeps its own space above.
   */
  fit?: boolean
}
