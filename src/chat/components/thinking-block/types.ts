import type { ReactNode } from 'react'

/**
 * The words on the block's toggle, one per state. Every field is optional, and
 * one you leave out keeps the library wording. An empty value falls back too,
 * since the toggle needs words to be a button a screen reader can name.
 */
export type ThinkingBlockLabels = {
  /** While reasoning streams. Defaults to `Thinking…`. */
  thinking?: ReactNode
  /**
   * Once reasoning has finished: words, or a function of the seconds it took.
   * Defaults to `Thought for {seconds}s`. Given words, no time is shown.
   */
  thought?: ReactNode | ((seconds: number) => ReactNode)
  /**
   * Reasoning stepped aside for a tool call and has no duration yet. Defaults
   * to `Reasoning paused`.
   */
  paused?: ReactNode
}

export type ThinkingBlockProps = {
  className?: string
  /** The reasoning, as far as it has arrived. */
  text: string
  /** Still reasoning: the label shimmers. */
  active: boolean
  /** How long it took, once done. */
  durationSec?: number
  /** The words on the toggle; see `ThinkingBlockLabels`. Left out, the library wording. */
  labels?: ThinkingBlockLabels
}
