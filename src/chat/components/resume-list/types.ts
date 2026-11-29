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
  items: ResumeItem[]
  /** Default "Pick up where you left off". */
  heading?: string
  /** The glyph before each row. Default the assistant's avatar. */
  icon?: (item: ResumeItem) => ReactNode
}
