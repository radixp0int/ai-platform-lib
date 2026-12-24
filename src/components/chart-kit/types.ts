import type { ReactNode, Ref } from 'react'

/** How a line is drawn, so lines differ without a second hue. */
export type Dash = 'solid' | 'dashed' | 'dotted'

/** A mark's shape in a key or a tooltip: a block of colour, a dot, a diamond or a short line. */
export type SwatchShape = 'square' | 'circle' | 'diamond' | 'line'

export type SwatchProps = {
  /** Any CSS colour. Default: the accent. */
  color?: string
  /** Default `square`. */
  shape?: SwatchShape
  /** A `line`'s dash. Default `solid`. */
  dash?: Dash
  /** `sm` in a tooltip row, `md` in a key. Default `md`. */
  size?: 'sm' | 'md'
  className?: string
}

/** One entry in a chart's key: a name and the mark it stands for. */
export type ChartKeyItem = Omit<SwatchProps, 'size' | 'className'> & { name: string }

export type ChartKeyProps = {
  /** The entries of the key, in order. */
  items: readonly ChartKeyItem[]
  /** Set closer, in 11px text, for a compact chart. */
  compact?: boolean
  className?: string
}

export type TipRowProps = {
  className?: string
  /** What the figure is. */
  name: ReactNode
  /** The figure, set at the end of the row. */
  value: ReactNode
  /** The mark the row stands for, drawn small before the name. */
  swatch?: Omit<SwatchProps, 'size'>
  /** A heading or total: the whole row in the strongest ink. */
  strong?: boolean
}

/**
 * How tall a chart's plot is: pixels, or `'fill'` to take whatever height its
 * parent gives it, less the key and the axis labels. A filled chart needs a
 * parent with a height of its own (a grid row, a flex item, a fixed tile); it
 * is never shorter than 96px.
 */
export type ChartHeight = number | 'fill'

export type ChartEmptyProps = {
  className?: string
  /** The chart's name, read with the message. */
  label: string
  /**
   * The height the chart would take, so the page doesn't jump when data
   * arrives, or `'fill'` for its parent's. Default 160.
   */
  height?: ChartHeight
  /** What to say. Default `No data to show`. */
  children?: ReactNode
}

export type GapMaskProps = {
  /** From `useGapId`; the masked group takes `mask={`url(#${id})`}`. */
  id: string
  /** The area the mask covers, in the SVG's own units: `[x, y, width, height]`. */
  box: readonly [number, number, number, number]
  /** Path data for each gap, such as the edge between two bands. */
  cuts: readonly string[]
  /** The gap's width in screen pixels. Default 2. */
  width?: number
}

export type LabelProbeProps = {
  /** All the labels; the longest is drawn. */
  labels: readonly string[]
  ref?: Ref<HTMLSpanElement>
  /** Classes for the type the labels are drawn in, such as `tabular-nums`. */
  className?: string
}
