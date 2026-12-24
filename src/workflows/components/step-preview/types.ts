export type StepPreviewProps = {
  /** The step's name. */
  title: string
  /** The stage the step belongs to, in small caps over the title. */
  stage?: string
  /** Sets the title in monospace, for a step named as code. */
  mono?: boolean
  /** A line or two about it. */
  summary?: string
  /** Opens the step in full. */
  onOpen: () => void
  /** Closes the preview. */
  onClose: () => void
  /** Default "Open in details". */
  openLabel?: string
  /** Where it sits: the canvas pins it to a corner. */
  className?: string
}
