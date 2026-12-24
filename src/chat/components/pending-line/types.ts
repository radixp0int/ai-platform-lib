import type { ReactNode } from 'react'

/** One thing the pending line can say, and from when. */
export type PendingLineStep = {
  /**
   * Seconds since the turn started at which these words take over. Left out, 0:
   * the words are there from the start. Steps are read in `after` order, so the
   * list need not be sorted.
   */
  after?: number
  text: ReactNode
}

export type PendingLineProps = {
  className?: string
  /**
   * What the line says while a turn has started and nothing has come back.
   *
   * - A string says the same thing throughout: `'Looking through your files…'`.
   * - A list of steps says something new each time an `after` passes:
   *   `[{ text: 'Working on it…' }, { after: 5, text: 'Still going…' }]`.
   * - Left out, the library wording: `Working on it…`, then `Still working on
   *   it…` at 5 s and `This is taking longer than usual…` at 10 s.
   * - `null`, `false`, an empty string or an empty list shows nothing.
   */
  label?: string | readonly PendingLineStep[] | null | false
}
