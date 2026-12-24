import type { ReactNode } from 'react'
import type { Suggestion } from '../../engine/types'

/**
 * The words around suggested questions. One `heading` is shared by the list on
 * the empty page, the sparkle menu and suggest-as-you-type, so a host that
 * stops suggesting "for today" changes it once.
 */
export type SuggestionsLabels = {
  /** Over the list on the empty page, the menu, and suggest-as-you-type. */
  heading: string
  /** The sparkle menu's accessible name. */
  menuName: string
  /** Under the menu's heading: where the questions come from. */
  menuHint: ReactNode
  /** In the menu when there are no suggestions. */
  menuEmpty: ReactNode
}

export type SuggestionsMenuProps = {
  className?: string
  /** Today's suggested questions, best first. The menu shows them all. */
  suggestions: Suggestion[]
  /** Put a suggestion in the draft — picking one never sends by itself. */
  onSelect?: (text: string) => void
  /**
   * The old name of `onSelect`.
   * @deprecated Renamed to `onSelect`. Goes after one release.
   */
  onPick?: (text: string) => void
  /** Add a suggestion to the queue. Omitted, rows offer no queue button. */
  onQueue?: (text: string) => void
  /** Suggest-as-you-type, switched from the menu's footer. */
  typeahead: boolean
  /** Called when that switch is pressed. */
  onTypeaheadChange: (on: boolean) => void
  /** Compact density: a smaller trigger and a narrower panel. */
  compact: boolean
  /** Which way the panel opens. Up above a docked composer; down under the
   *  centered one, where there is no room above. */
  placement?: 'up' | 'down'
  /** Any you leave out keep the library wording. */
  labels?: Partial<SuggestionsLabels>
}

export type SuggestionListProps = {
  className?: string
  id: string
  /** Heading above the rows — "Today's suggestions", "Matches". */
  label: string
  /** The suggestions under the heading. */
  items: Suggestion[]
  /** The typed text, bolded where it occurs in each row. */
  query: string
  /** Row under the keyboard; -1 or omitted for none. */
  activeIndex?: number
  /**
   * The old name of `activeIndex`.
   * @deprecated Renamed to `activeIndex`. Goes after one release.
   */
  active?: number
  /** Called with the picked text. */
  onSelect?: (text: string) => void
  /**
   * The old name of `onSelect`.
   * @deprecated Renamed to `onSelect`. Goes after one release.
   */
  onPick?: (text: string) => void
  /** For a small panel. */
  compact: boolean
  /** Whether the list opens above or below the box. */
  placement?: 'up' | 'down'
}

export type SuggestedQuestionsProps = {
  className?: string
  /** The questions to offer. */
  suggestions: Suggestion[]
  /** Ask it — the empty state sends the question straight away. */
  onSelect?: (text: string) => void
  /**
   * The old name of `onSelect`.
   * @deprecated Renamed to `onSelect`. Goes after one release.
   */
  onPick?: (text: string) => void
  /** How many to show, best first. */
  limit?: number
  /** Smaller rows, without the reasons — for a narrow column. */
  compact?: boolean
  /** The row the assistant is typing into the composer, drawn in the brand
   *  colour so the two read as one suggestion. -1 or omitted for none. */
  activeIndex?: number
  /** Only `heading` is used here. Any you leave out keep the library wording. */
  labels?: Partial<SuggestionsLabels>
}
