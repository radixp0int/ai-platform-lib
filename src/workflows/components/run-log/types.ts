import type { LogEntry } from '../../engine/index'

export type RunLogProps = {
  className?: string
  /** The log lines, oldest first. */
  entries: LogEntry[]
  /** How many older lines the cap dropped. */
  trimmed: number
  /** Whether the drawer is out. */
  open: boolean
  /** Step id → title, so a line can be attributed to the step it names. */
  stepTitles: Map<string, string>
  /** Called with a step's id when its name is pressed. */
  onSelectStep: (id: string) => void
  /** Called with `false` when the reader closes the drawer. */
  onOpenChange?: (open: boolean) => void
  /**
   * The old name of `onOpenChange`.
   * @deprecated Renamed to `onOpenChange`. Goes after one release.
   */
  onClose?: () => void
}
