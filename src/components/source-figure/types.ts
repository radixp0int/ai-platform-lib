import type { ReactNode } from 'react'
import type { DownloadControls } from '../../primitives/download-button'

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
  /** The download button's name, such as `Download chart as PNG`. */
  download: string
  /** Said, and the button's name, once the file is saved. */
  downloaded: string
  /** Said, and the button's name, if the picture could not be made. */
  downloadFailed: string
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

export type SourceFigureProps = (DownloadControls & {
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
  /**
   * While `drawn`: a file name, such as the chart's title, which turns on a
   * button that saves the drawing as a PNG of that name (made safe, with
   * `.png` added). It takes a picture of what is on screen, in the current
   * theme, on the figure's own surface. Leave it out, or pass `false`, for no
   * button. `onDownload` and its companions let the host act on the picture
   * or change how it is made.
   */
  download?: string | false
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<SourceFigureLabels>
}) & { className?: string }
