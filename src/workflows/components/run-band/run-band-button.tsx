import type { RunBandButtonProps } from './types'

// The shared part sets no side padding: two utilities of one kind on one
// element are settled by stylesheet order, not by which was written last, so
// each shape adds its own.
const base =
  'inline-flex h-8 items-center gap-1.5 rounded-control border border-white/25 bg-white/6 text-ui-small font-extrabold text-white transition hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40'

/** A button drawn for the navy band over a run. */
export function RunBandButton({
  iconOnly = false,
  className = '',
  type = 'button',
  ...props
}: RunBandButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`${base} ${iconOnly ? 'w-8 shrink-0 justify-center' : 'px-3'} ${className}`}
    />
  )
}
