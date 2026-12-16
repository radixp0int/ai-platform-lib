import type { CSSProperties, ReactNode } from 'react'

/** The room a y axis's title takes left of its labels, in pixels: a line of 11px type and a gap. */
export const Y_TITLE_ROOM = 20

/**
 * A y axis's title, up the left of its plot and reading bottom to top, centred
 * along it; one longer than the plot is cut short. It fills the height of the
 * positioned parent it is in, and takes the left edge unless `style` moves it.
 */
export function YAxisTitle({
  children,
  className = '',
  style,
}: {
  children: ReactNode
  /** Padding to set the title off a part of the parent that is not the plot, such as a top margin. */
  className?: string
  style?: CSSProperties
}) {
  return (
    <div
      data-axis-title="y"
      className={`absolute inset-y-0 left-0 flex w-4 items-center justify-center ${className}`}
      style={style}
    >
      <span className="max-h-full rotate-180 overflow-hidden text-label text-ellipsis whitespace-nowrap text-ink-soft [writing-mode:vertical-rl]">
        {children}
      </span>
    </div>
  )
}

/** An x axis's title, centred under the labels along its foot. `style` sets the margins that line it up with the plot. */
export function XAxisTitle({
  children,
  className = '',
  style,
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
}) {
  return (
    <div
      data-axis-title="x"
      className={`mt-1 text-center text-label text-ink-soft ${className}`}
      style={style}
    >
      {children}
    </div>
  )
}
