import { createContext } from 'react'
import type { CountLabel } from './types'

/** What a control with a limit tells its `Field`, so the field can show it. */
export type FieldCountInfo = {
  length: number
  max: number
  label?: CountLabel
}

/**
 * What a `Field` shares with the label, the notes and the control inside it, so
 * that none of them is given an id by hand. Read it through `useFieldControl`,
 * not directly.
 */
export type FieldContextValue = {
  /** The control's id, and so the label's `htmlFor`. */
  controlId: string
  /** A control given its own `id` says so, so the label still points at it. */
  setControlId: (id: string | null) => void
  invalid: boolean
  descriptionId: string
  errorId: string
  countId: string
  /** Ids of the notes that are on screen, for the control's `aria-describedby`. */
  parts: { description?: string; error?: string }
  /** A note says it is on screen. Returns the call that says it is gone. */
  registerPart: (part: 'description' | 'error', id: string) => () => void
  count: FieldCountInfo | null
  setCount: (count: FieldCountInfo | null) => void
  /**
   * What the control says is wrong with its own value, such as a pattern it does
   * not match; null while it is fine. The field draws it as the error when the
   * page has not said anything itself.
   */
  setProblem: (message: string | null) => void
}

export const FieldContext = createContext<FieldContextValue | null>(null)
