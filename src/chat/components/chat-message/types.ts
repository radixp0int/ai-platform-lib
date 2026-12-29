import type { ReactNode } from 'react'
import type {
  AskedOverChip,
  AskedOverScope,
  Message,
  MessageFeedback,
  ScopeUnit,
} from '../../engine/types'
import type { MarkdownChartOptions, MarkdownQuoteStyle } from '../markdown'
import type { PendingLineProps } from '../pending-line'
import type { SourceStripProps } from '../source-strip'
import type { ThinkingBlockProps } from '../thinking-block'
import type { ToolCallChipProps } from '../tool-call-chip'
import type { TurnTraceLabels } from '../turn-trace'

/**
 * The words a message carries that no other component owns: the note under a
 * stopped reply, the action row's names and tooltips, and the one-time citation
 * tip. The reasoning toggle, the source pills, the pending line, tool calls and
 * the trace have their own (`thinkingLabels`, `sourcesLabel`, `pendingLabel`,
 * `toolLabels`, `traceLabels`).
 */
export type ChatMessageLabels = {
  /** Under a reply the reader stopped. */
  stopped: ReactNode
  /** The copy action under a question: its accessible name and tooltip. */
  copyQuestion: string
  /** The copy action under a reply. */
  copyResponse: string
  /** On a reply with sources, that action opens a menu: the copy that keeps
   *  the `[n]` numbers and lists the sources… */
  copyWithCitations: string
  /** …and the one with the numbers taken out. */
  copyWithoutCitations: string
  /** The line above the source list in the copied text. */
  copiedSourcesHeading: string
  /** Regenerate: the accessible name… */
  regenerate: string
  /** …and the tooltip. */
  regenerateTip: string
  /** The thumbs up: its accessible name and tooltip. */
  goodResponse: string
  /** The thumbs down. */
  poorResponse: string
  /** The tip over the first cited answer, given that answer's first source
   *  number so it can point at `[1]`. */
  sourceTip: (firstSourceId: number) => ReactNode
  /** What a screen reader hears when a reply finishes: given its words, without
   *  markdown or `[n]` markers. Default `Reply: …`, or `Reply stopped`. Used by
   *  `Conversation` and the chat widget. */
  replyAnnouncement?: (reply: { text: string; stopped: boolean }) => string
}

export type ChatMessageProps = {
  className?: string
  /** The turn to draw, as `useChat` records it. */
  message: Message
  /**
   * Renders the host's surfaces after the reply text, including on replies
   * without text. Called for assistant messages with surface references.
   * Return null when there is nothing to mount.
   */
  renderAssistantSurface?: (message: Message) => ReactNode
  /** When provided, a finished answer's follow-up suggestions are offered.
   *  Callers opt out per message by omitting it — typically every message but
   *  the last, so branches don't stack up the thread. */
  onFollowup?: (text: string) => void
  /** When provided, a failed turn offers a Retry that re-runs it. */
  onRetry?: (id: number) => void
  /** Held while a turn is in flight, so a follow-up can't jump the send queue. */
  busy?: boolean
  /**
   * Called with the answer's `id` when the reader presses regenerate, the same
   * as `onRetry`, so `useChat`'s `retry` fits both. The button is drawn only
   * when this is passed: leave it out and there is no button, with copy and the
   * thumbs still shown. It waits while `busy`.
   */
  onRegenerate?: (id: number) => void
  /**
   * Called when the reader presses a thumb under an answer, or presses it again
   * to take it back: `{ serverId, vote, question, answer }`, ready to send to
   * your backend. `serverId` is `message.serverId`. It is called on the press
   * itself, so open your own dialog from it, for a reason after a thumbs down,
   * and set `message.vote` to `null` if the reader cancels. The thumb shows
   * what was pressed meanwhile, and what `message.vote` records after.
   */
  onFeedback?: (feedback: MessageFeedback) => void
  /** Called with this message's local id as the reader changes their vote. */
  onVoteChange?: (messageId: number, vote: MessageFeedback['vote']) => void
  /** The question this answer replies to, passed on to `onFeedback`.
   *  `Conversation` and the widget fill it in. */
  question?: string
  /** Copy, regenerate (given `onRegenerate`) and the vote under a finished
   *  answer, and the copy action under a question. Defaults to shown. A
   *  message with a `trace` still offers the turn's details when this is off;
   *  delete the field to hide those too. */
  showActions?: boolean
  /**
   * The filters in force now, as chips. A question recorded under different
   * ones says so. Compared against, never drawn — the message renders its own
   * snapshot. Omit when the host has no filters.
   */
  scopeChips?: AskedOverChip[]
  /** Offered on a changed record: put that scope back. */
  onRestoreScope?: (scope: AskedOverScope) => void
  /** What a recorded scope’s count is of. Defaults to `items`. */
  scopeUnit?: ScopeUnit
  /**
   * Show the one-time "citations open the source" tip on this message if it
   * has sources and the tip hasn't been dismissed yet. The caller decides
   * which message this is (typically the first cited answer in the
   * conversation) — ChatMessage itself only knows about its own message, not
   * its siblings.
   */
  showSourceTip?: boolean
  /**
   * How quotes in the answer look — `{ quoteRail, quoteFont, quoteSpacing,
   * quoteTint }`, passed straight to `Markdown`. Omit for the library quote.
   */
  quote?: MarkdownQuoteStyle
  /**
   * The charts the answer draws: their wording and their download button,
   * including `onDownload` to take the picture, passed straight to `Markdown`.
   * Omit for the library's.
   */
  chart?: MarkdownChartOptions
  /**
   * The label above the source pills, passed to `SourceStrip`. Left out, or
   * `null` or `false`, there is none. Pass `{ text, icon, bold, size }`, all
   * optional, to show one: `{}` reads `Citations:`, and `icon: true` adds the
   * library's document icon.
   */
  sourcesLabel?: SourceStripProps['label']
  /**
   * The words on the reasoning toggle, passed to `ThinkingBlock`: `{ thinking,
   * thought, paused }`, one per state, all optional. Left out, the library
   * wording: `Thinking…`, `Thought for 4s` and `Reasoning paused`.
   */
  thinkingLabels?: ThinkingBlockProps['labels']
  /**
   * True from the moment this turn starts until the first thing comes back,
   * which is when the pending line is shown (see `pendingLabel`). `Conversation`
   * sets it for the turn in flight. Left out, a message is waiting while its
   * reasoning is active and nothing has arrived, which is how `useChat` opens a
   * turn. A message with words, reasoning, a tool call, a rendered surface,
   * an error or a stop is never waiting.
   */
  awaiting?: boolean
  /**
   * What the line under the orb says while the turn waits for its first event,
   * passed to `PendingLine`: a string, or a list of `{ after, text }` steps
   * that say something new once `after` seconds have passed. Left out,
   * `Working on it…`, then `Still working on it…` at 5 s and `This is taking
   * longer than usual…` at 10 s. `null` or `false` shows nothing.
   */
  pendingLabel?: PendingLineProps['label']
  /**
   * The note under a stopped reply, the action row's names and tooltips, and
   * the citation tip: `{ stopped, copyQuestion, copyResponse,
   * copyWithCitations, copyWithoutCitations, copiedSourcesHeading, regenerate,
   * regenerateTip, goodResponse, poorResponse, sourceTip }`. Any you leave out
   * keep the library wording.
   */
  messageLabels?: Partial<ChatMessageLabels>
  /** The words on each tool call's chip: `{ running, input, output }`. */
  toolLabels?: ToolCallChipProps['labels']
  /** The words in the turn's trace, and on a failed turn: `{ answered,
   *  stoppedAfter, failedAfter, recovered, recoveredNote, tokens,
   *  couldNotAnswer, retry }`. */
  traceLabels?: Partial<TurnTraceLabels>
}
