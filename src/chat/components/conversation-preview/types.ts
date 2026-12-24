import type { ReactNode } from 'react'

export type ConversationPreviewLabels = {
  /** Names the region. */
  preview: string
  back: string
  continue: string
  pin: string
  unpin: string
  share: string
  rename: string
  delete: string
  titleField: string
  save: string
  cancel: string
  /** What the delete asks before it happens. */
  confirm: (title: string) => string
  confirmName: string
  confirmDelete: string
  keep: string
  lastAnswer: string
  sources: string
  followups: string
}

export type ConversationPreviewProps = {
  className?: string
  /** The chat's title. */
  title: string
  /** What the chat was about, as a pill before the facts. */
  tag?: string
  /** "6 messages", "2 sources", "Updated yesterday". */
  facts?: string[]
  /** Where "Continue the chat" goes. */
  continueHref: string
  /** Whether the chat is pinned. */
  pinned: boolean
  /** Pins or unpins it. */
  onTogglePin: () => void
  /** A new title, trimmed and not empty. */
  onRename: (title: string) => void
  /** The delete was confirmed. */
  onDelete: () => void
  /** Optional actions for the selected chat, such as ConversationExport. */
  actions?: ReactNode
  /** Given, there is a Share action. */
  onShare?: () => void
  /** The latest answer as Markdown, shown as a quote. */
  lastAnswer?: string
  /** Names of the sources the answer used. */
  sources?: string[]
  /** Questions to carry on with. */
  followups?: string[]
  /** Called with the picked follow-up question. */
  onFollowup?: (question: string) => void
  /** Shows a way back to the list, for a screen where the two take turns. */
  onBack?: () => void
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<ConversationPreviewLabels>
}
