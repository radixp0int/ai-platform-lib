import type { AnswerKind } from '../../engine/conversation-map'

/** The words on the conversation map. Any you leave out keep the library wording. */
export type ConversationMapLabels = {
  /** Names the map to a screen reader. */
  name: string
  /** The corner handle's name while the map is closed. */
  handleOpen: string
  /** The corner handle's name while the map is kept open. */
  handlePinned: string
  /** The line over the miniature while it is only previewing. */
  keepOpen: string
  /** The button that folds the map back to its handle. */
  minimize: string
  /** The outline's heading. */
  outlineTitle: string
  /** The line under it: how many questions. */
  outlineCount: (count: number) => string
  /** The handle that brings a minimized outline back. */
  showOutline: string
  /** The button that folds the outline to its handle. */
  minimizeOutline: string
  /** "Question 4 of 14". */
  question: (index: number, total: number) => string
  /** What the answer holds, under the question. */
  answer: (kind: string) => string
  /** What each kind of answer is called. */
  kinds: Record<AnswerKind, string>
}

/** Where a conversation stands in its scroller, in pixels. */
export type MapGeometry = {
  /** Where each question starts, from the top of what scrolls. */
  tops: number[]
  scrollTop: number
  viewHeight: number
  scrollHeight: number
}

/** What both drawings of the map are given. */
export type MapViewProps = {
  className?: string
  /** The questions in the thread, in order. */
  turns: import('../../engine/conversation-map').MapTurn[]
  /** Where each sits in the scroller, from `useConversationMap`. */
  geometry: MapGeometry
  /** The index of the turn being read. */
  current: number
  /** Scroll to the start of a turn. */
  onJump: (index: number) => void
  /** Scroll so that this share (0 to 1) of the thread is mid-screen. */
  onScrub: (ratio: number, instant?: boolean) => void
  /** The map's words. */
  labels: ConversationMapLabels
}
