import type { KbdProps } from './types'
export function Kbd({ children }: KbdProps) {
  return (
    <kbd className="rounded border border-b-2 border-line bg-panel-solid px-1 font-sans text-2xs font-bold text-ink-soft">
      {children}
    </kbd>
  )
}
