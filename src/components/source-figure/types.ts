import type { ReactNode } from 'react'

export type SourceFigureLabels = {
  /** Said in the placeholder while `status` is `pending`. */
  drawing: string
  /** The button that goes back to the drawing from another view, such as `Diagram`. */
  drawn: string
  /** That button's accessible name, such as `Show diagram`. */
  showDrawn: string
  source: string
  showSource: string
  copy: string
  copied: string
}

/** A view besides the drawing and its source, such as the numbers as a table. */
export type SourceFigureView = {
  id: string
  /** The button's text while the view is hidden, such as `Table`. */
  label: string
  /** The button's accessible name while the view is hidden. */
  showLabel: string
  render: () => ReactNode
}

export type SourceFigureProps = {
  /** The caption: what kind of figure this is, such as `Flowchart` or `Heatmap`. */
  label: string
  /** What the figure is drawn from. The copy button copies it, and Source shows it as written. */
  source: string
  /**
   * `pending`: still arriving or loading — a fixed-size placeholder with no
   * controls, so the answer around it never moves. `drawn`: `children`, with
   * a button for each view and for the source. `failed`: `note`, then the
   * source.
   */
  status: 'pending' | 'drawn' | 'failed'
  /** The drawing, while `drawn`. It fades in over the placeholder it replaces. */
  children?: ReactNode
  /** While `failed`: one plain sentence above the source. */
  note?: string
  /** While `pending`: drawn faintly behind the placeholder's message, such as the work so far. */
  backdrop?: ReactNode
  /** Views offered besides the drawing and its source, each behind a button in the caption. */
  views?: readonly SourceFigureView[]
  labels?: Partial<SourceFigureLabels>
}
