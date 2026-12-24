export type ConversationLink = {
  id: string
  title: string
  /** A line under the title: the area, or what is waiting. */
  sub?: string
  href: string
}

/** Chats under a small heading: Pinned, Today, Yesterday. */
export type ConversationPanelSection = { label: string; items: ConversationLink[] }

export type ConversationPanelLabels = {
  search: string
  /** The heading over what a search finds. */
  matches: string
  noMatch: string
  history: string
}

export type ConversationPanelProps = {
  className?: string
  /** In order. A section keeps its heading when it is empty. */
  sections: ConversationPanelSection[]
  /** What a search looks through. Default: every section's items. */
  searchable?: ConversationLink[]
  /** The open chat, marked in the list. */
  activeId?: string
  /**
   * The old name of `activeId`.
   * @deprecated Renamed to `activeId`. Goes after one release.
   */
  currentId?: string
  /** A row to the full history above the sections. */
  history?: { href: string; sub?: string; current?: boolean }
  /** A chat started here and not saved yet, listed first in the section it names. */
  fresh?: { section: string; title: string; sub?: string }
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<ConversationPanelLabels>
}
