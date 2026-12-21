import { DASH } from './palette'
import type { SwatchProps } from './types'

/** About the same ink each, so no shape looks like more. The small and turned
 *  corners are scaled down with their mark, so they are not radius tokens. */
const SHAPES = {
  square: { sm: 'size-2 rounded-[2px]', md: 'size-2.5 rounded-mark' },
  circle: { sm: 'size-2 rounded-full', md: 'size-2.5 rounded-full' },
  diamond: { sm: 'size-[7px] rotate-45 rounded-[1px]', md: 'size-2 rotate-45 rounded-[1.5px]' },
}

/**
 * The mark a series is drawn with, small: in a key, a tooltip row, or as a
 * scatter plot's dot. Always hidden from screen readers; the name beside it
 * says what it is.
 */
export function Swatch({
  color,
  shape = 'square',
  dash = 'solid',
  size = 'md',
  className = '',
}: SwatchProps) {
  if (shape === 'line') {
    return (
      <svg
        width="18"
        height="8"
        aria-hidden="true"
        className={`shrink-0 text-accent ${className}`}
        style={color ? { color } : undefined}
      >
        <path
          d="M1,4 H17"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray={DASH[dash]}
        />
      </svg>
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 ${SHAPES[shape][size]} ${color ? '' : 'bg-accent'} ${className}`}
      style={color ? { background: color } : undefined}
    />
  )
}
