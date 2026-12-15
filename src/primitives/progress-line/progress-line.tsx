import type { ProgressLineProps } from './types'

/**
 * A thin line with a short orange light crossing it: something is under way and there is no telling
 * how far along it is. With a `label` it is a `progressbar` by that name, without one decoration.
 *
 * `className` gives it its size, place and track colour, and replaces the default. With reduced
 * motion the light does not travel: the line is lit evenly and softly.
 */
export function ProgressLine({
  label,
  className = 'h-1 w-50 rounded-full bg-loading-line/18',
  ...rest
}: ProgressLineProps) {
  // The light is placed against the line, so the line has to be its frame, unless the caller has
  // already placed it, and `relative` would undo that.
  const placed = /(^|\s)(absolute|fixed|sticky)(\s|$)/.test(className)

  return (
    <span
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`${placed ? '' : 'relative'} block overflow-hidden ${className}`.trim()}
      {...rest}
    >
      <span className="absolute inset-y-0 left-0 w-[36%] animate-comet rounded-[inherit] bg-linear-to-r from-transparent via-loading-line via-78% to-loading-line-hi motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-60" />
    </span>
  )
}
