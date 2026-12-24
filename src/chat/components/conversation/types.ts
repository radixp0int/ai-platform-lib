import { type ReactNode } from 'react'
import {
  type AskedOverChip,
  type AskedOverScope,
  type Message,
  type ScopeUnit,
} from '../../engine/types'
import type { ConversationMapStyle } from '../../../lib/settings/conversation-map'
import type { QueueControls } from '../queued-composer'
import type { ConversationMapLabels } from '../conversation-map'
import type { ChatMessageProps } from '../chat-message'
import type { ComposerProps } from '../composer'
import type { MarkdownChartOptions, MarkdownQuoteStyle } from '../markdown'
import type { PendingLineProps } from '../pending-line'
import type { SourceStripProps } from '../source-strip'
import type { SuggestionsLabels } from '../suggestions'
import type { ThinkingBlockProps } from '../thinking-block'

export type ConversationProps = (QueueControls &
  // Required here: the page before the first message lays today's suggestions out.
  Required<Pick<QueueControls, 'suggestions'>> & {
    /** The small print under the composer. */
    disclaimer?: string
    /** What a new chat shows above the composer, usually a `Greeting`. */
    greeting?: ReactNode
    /** Controls of your own in the composer's row, before and after the first
     *  message: a `SourcePicker`, say. */
    composerTools?: ReactNode
    /** The transcript, oldest first. */
    messages: Message[]
    /** Renders the host's surfaces in assistant messages with surface references. */
    renderAssistantSurface?: ChatMessageProps['renderAssistantSurface']
    /**
     * A past conversation is being fetched. The thread shows placeholders in
     * place of `messages` — and in place of the greeting, which an empty list
     * would otherwise bring up and then replace — and the composer holds its
     * send: the reader can start a draft, but nothing goes until it ends.
     */
    loading?: boolean
    /** What a screen reader hears while `loading`. Defaults to "Loading the conversation…". */
    loadingLabel?: string
    /** Filters in force now — a question recorded under different ones says so. */
    scopeChips?: AskedOverChip[]
    /** Puts back the filters a question was asked over. */
    onRestoreScope?: (scope: AskedOverScope) => void
    /** What a recorded scope’s count is of. Defaults to `items`. */
    scopeUnit?: ScopeUnit
    /** Asks a failed turn again, by the answer's id. */
    onRetry: (id: number) => void
    /** Offers regenerate under each finished answer, and is called with that
     *  answer's `id`. `useChat`'s `retry` fits. Left out, there is no button,
     *  and copy and the thumbs stay. */
    onRegenerate?: ChatMessageProps['onRegenerate']
    /** Called when the reader presses a thumb under an answer, or takes it
     *  back: `{ serverId, vote, question, answer }`, for your backend. A
     *  message's own `vote` shows the verdict on record. */
    onFeedback?: ChatMessageProps['onFeedback']
    /** Record a changed vote on its local message, for example with `useChat.setVote`. */
    onVoteChange?: ChatMessageProps['onVoteChange']
    /** Demo toggle: the copy / regenerate / vote row under a finished answer. */
    showActions?: boolean
    /**
     * Lays out the page before the first message, given the composer to place
     * in it — a greeting band with the composer lifted over its edge, say. Left
     * out, the page is the greeting, the composer and today's suggestions.
     */
    landing?: (composer: ReactNode) => ReactNode
    /**
     * A standing notice docked above the composer once the chat has begun — an
     * `Alert variant="bar"`. While it shows, the disclaimer line under the
     * composer steps aside, so the same words are not said twice.
     */
    notice?: ReactNode
    /** How quotes in the answers look, passed to each message's `Markdown`. */
    quote?: MarkdownQuoteStyle
    /** The charts in the answers: their wording and their download button, passed to each message. */
    chart?: MarkdownChartOptions
    /** The label above each answer's source pills. Left out, or `null` or
     *  `false`, there is none. Pass `{ text, icon, bold, size }`, all optional,
     *  to show one: `{}` reads `Citations:`, and `icon: true` adds the
     *  library's document icon. */
    sourcesLabel?: SourceStripProps['label']
    /** The words on each answer's reasoning toggle: `{ thinking, thought,
     *  paused }`, all optional. Left out, the library wording. */
    thinkingLabels?: ThinkingBlockProps['labels']
    /** What the line under the orb says while a turn waits for its first event:
     *  a string, or a list of `{ after, text }` steps that say something new
     *  once `after` seconds have passed. Left out, `Working on it…`, then
     *  `Still working on it…` at 5 s and `This is taking longer than usual…` at
     *  10 s. `null` or `false` shows nothing. */
    pendingLabel?: PendingLineProps['label']
    /** The note under a stopped reply, the action row's names and tooltips, and
     *  the citation tip. Any you leave out keep the library wording. See
     *  `ChatMessageLabels`. */
    messageLabels?: ChatMessageProps['messageLabels']
    /** The words on each tool call's chip: `{ running, input, output }`. */
    toolLabels?: ChatMessageProps['toolLabels']
    /** The words in each turn's trace, and on a failed turn, including the
     *  verdict and the Retry button. See `TurnTraceLabels`. */
    traceLabels?: ChatMessageProps['traceLabels']
    /** What the empty box says: `{ placeholder, queuePlaceholder,
     *  listeningPlaceholder }`. Left out, `Ask anything…` and the others. */
    composerLabels?: ComposerProps['labels']
    /** The words around the suggested questions, on the empty page and in the
     *  composer: `{ heading, menuName, menuHint, menuEmpty }`. One `heading`
     *  covers the list, the sparkle menu and suggest-as-you-type. */
    suggestionsLabels?: Partial<SuggestionsLabels>
    /**
     * A map of a long thread, so the reader can jump back to an earlier
     * question. `'corner'` is a handle at the top left that opens the chat in
     * miniature when pointed at, and stays open when clicked. `'outline'` is
     * the questions as a list in a panel on the right. Left out, or `false`,
     * there is none. It appears once the thread runs past two screens, and
     * only from 1024px wide.
     */
    conversationMap?: ConversationMapStyle | false
    /** The words on the map: its names, its heading and what each kind of
     *  answer is called. Any you leave out keep the library wording. */
    mapLabels?: Partial<ConversationMapLabels>
  }) & { className?: string }
