import type { ChartBlockProps } from '../../../components/chart-block'
import type { Highlight, Source } from '../../engine/types'

/**
 * The quote's rail. `subtle` is the 2px `--rail` every turn rail uses
 * (reasoning, tool payloads, the trace). `accent` is 3px in the paler
 * `--rail-accent`: decoration rather than a 3:1 cue, so pair it with
 * `quoteTint` or `quoteFont="italic"` when the quote must stand out on its own.
 */
export type MarkdownQuoteRail = 'subtle' | 'accent'

/** `italic` is soft ink, slanted. `regular` is upright, in full body ink. */
export type MarkdownQuoteFont = 'italic' | 'regular'

/**
 * Room inside the rail. `snug` is 16px to the left of the text and nothing
 * above or below. `roomy` is 12px above and below and 14px either side — what
 * a tinted quote needs so its text doesn't touch the panel's edge.
 */
export type MarkdownQuoteSpacing = 'snug' | 'roomy'

/**
 * What a host can set on the charts an answer draws: their wording, whether
 * each has a download button and what the file is called, and what happens to
 * the picture (`onDownload`, `onDownloadError`) and how it is made
 * (`downloadScale`, `downloadBackground`, `downloadExclude`), and where a
 * title sits (`titleAlign`). See `ChartBlockProps`.
 */
export type MarkdownChartOptions = Pick<
  ChartBlockProps,
  | 'labels'
  | 'download'
  | 'onDownload'
  | 'onDownloadError'
  | 'downloadScale'
  | 'downloadBackground'
  | 'downloadExclude'
  | 'titleAlign'
>

export type MarkdownProps = {
  /** The Markdown to draw. */
  text: string
  /** More is on the way: a half-written citation marker is hidden and a cursor drawn. */
  streaming?: boolean
  /** When present, inline [n] markers matching a source id become chips. */
  sources?: Source[]
  /** Called with the source's id when a citation chip is pressed. */
  onCite?: (sourceId: number) => void
  /** Passages to highlight, grouped by referenceNumber. */
  highlights?: Highlight[]
  /** The reference (referenceNumber) whose passages should currently highlight. */
  activeRef?: number | null
  /** Blockquote rail. Defaults to `subtle`. */
  quoteRail?: MarkdownQuoteRail
  /** Blockquote text. Defaults to `italic`. */
  quoteFont?: MarkdownQuoteFont
  /** Blockquote padding. Defaults to `snug`. */
  quoteSpacing?: MarkdownQuoteSpacing
  /** A light wash behind the blockquote (`--quote-tint`). Defaults to off. */
  quoteTint?: boolean
  /** The charts in the text: their wording and their download button. Left out, the library's. */
  chart?: MarkdownChartOptions
}

/** The four blockquote options together, for a host that passes them through. */
export type MarkdownQuoteStyle = Pick<
  MarkdownProps,
  'quoteRail' | 'quoteFont' | 'quoteSpacing' | 'quoteTint'
>
