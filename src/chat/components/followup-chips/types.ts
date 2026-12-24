export type FollowupChipsProps = {
  className?: string
  /** Suggested prompts, in the user's voice — a pick sends the label verbatim. */
  items: string[]
  /** Called with the picked prompt's text. */
  onSelect?: (text: string) => void
  /**
   * The old name of `onSelect`.
   * @deprecated Renamed to `onSelect`. Goes after one release.
   */
  onPick?: (text: string) => void
  /** Held while a turn is in flight, so a pick can't jump the send queue. */
  disabled?: boolean
}
