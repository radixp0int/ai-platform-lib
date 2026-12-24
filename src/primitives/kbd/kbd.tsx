import type { KbdProps } from './types'
/** One key of a keyboard shortcut, drawn as a key cap. */
export function Kbd({ children, className = '' }: KbdProps) {
  return (
    <kbd
      className={`rounded border border-b-2 border-line bg-panel-solid px-1 font-sans text-2xs font-bold text-ink-soft ${className}`}
    >
      {children}
    </kbd>
  )
}
