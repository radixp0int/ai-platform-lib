import { type ReactNode } from 'react'
import {
  type AskedOverChip,
  type AskedOverScope,
  type Message,
  type ScopeUnit,
} from '../../engine/types'
import type { QueueControls } from '../queued-composer'
import type { MarkdownQuoteStyle } from '../markdown'

export type ConversationProps = QueueControls &
  // Required here: the page before the first message lays today's suggestions out.
  Required<Pick<QueueControls, 'suggestions'>> & {
    disclaimer?: string
    greeting?: ReactNode
    /** Controls of your own in the composer's row, before and after the first
     *  message: a `SourcePicker`, say. */
    composerTools?: ReactNode
    messages: Message[]
    /** Filters in force now — a question recorded under different ones says so. */
    scopeChips?: AskedOverChip[]
    onRestoreScope?: (scope: AskedOverScope) => void
    /** What a recorded scope’s count is of. Defaults to `items`. */
    scopeUnit?: ScopeUnit
    onRetry: (id: number) => void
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
  }
