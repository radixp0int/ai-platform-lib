import type { ButtonHTMLAttributes } from 'react'

export type ThemeToggleProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Controlled theme. Omit to derive the initial theme from the document. */
  dark?: boolean
  /** The theme at first, when uncontrolled. */
  defaultDark?: boolean
  /** Called with the new theme. */
  onDarkChange?: (dark: boolean) => void
  /** Default THEME_MODE_KEY. Pass null to disable persistence. */
  storageKey?: string | null
  /** Default true. False lets a host apply its own theme scope. */
  applyToDocument?: boolean
  /** Accessible name while dark: what pressing does. */
  lightLabel?: string
  /** Accessible name while light. */
  darkLabel?: string
  /** Hover title while dark. */
  lightTitle?: string
  /** Hover title while light. */
  darkTitle?: string
}
