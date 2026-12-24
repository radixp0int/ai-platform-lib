import type { ReactNode } from 'react'
import { InsightsIcon } from '../../primitives/icons'
import type { ChartEmptyProps } from './types'

/**
 * A chart with nothing to draw: a dashed outline the chart's height (or its
 * parent's, filling), so the page doesn't jump when data arrives, and one
 * plain sentence. It keeps the chart's name, so a screen reader hears which
 * chart is empty.
 */
export function ChartEmpty({ className = '', label, height = 160, children }: ChartEmptyProps) {
  return (
    <div
      role="group"
      aria-roledescription="chart"
      aria-label={label}
      data-empty
      className={`flex flex-col items-center justify-center gap-1.5 rounded-control border border-dashed border-ink-soft/35 px-4 text-center text-ui-sm text-ink-soft ${height === 'fill' ? 'h-full min-h-24' : ''} ${className}`}
      style={height === 'fill' ? undefined : { minHeight: height }}
    >
      <InsightsIcon width={20} height={20} className="opacity-70" />
      <span>{children ?? 'No data to show'}</span>
    </div>
  )
}

/** A chart's keyboard tooltip, said aloud; the pointer's is for the eye alone. */
export function ChartLive({
  className = '',
  children,
}: {
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={`sr-only ${className}`} aria-live="polite" aria-atomic="true">
      {children}
    </div>
  )
}
