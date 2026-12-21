import { useEffect, useState } from 'react'
import { plural } from '../../lib/plural'
import type { CountLabel } from './types'

/** From this share of the limit the figure turns to a warning. */
const NEAR = 0.9
/** How long typing must pause before a screen reader is told where the count stands. */
const SPOKEN_AFTER_MS = 1000

const defaultLabel: CountLabel = (remaining) =>
  remaining < 0
    ? `${plural(-remaining, 'character')} too many`
    : `${plural(remaining, 'character')} remaining`

type CharacterCountProps = {
  /** On the spoken line, so a control can list it in `aria-describedby`. */
  id: string
  length: number
  max: number
  label?: CountLabel
}

/**
 * "12 / 80", under a field with a limit.
 *
 * The figure follows every keystroke and is hidden from assistive technology,
 * which would otherwise speak each one. What it hears is a line that settles
 * a second after typing stops. The control lists that line in its description,
 * so it is read on arrival too.
 */
export function CharacterCount({ id, length, max, label = defaultLabel }: CharacterCountProps) {
  const remaining = max - length
  const [spoken, setSpoken] = useState(remaining)
  useEffect(() => {
    const timer = setTimeout(() => setSpoken(remaining), SPOKEN_AFTER_MS)
    return () => clearTimeout(timer)
  }, [remaining])

  const tone =
    remaining < 0 ? 'text-danger-fg' : length >= max * NEAR ? 'text-caution' : 'text-ink-soft'
  return (
    // The notes beside it are `text-xs leading-relaxed`; the same on this box, not only on the
    // figure inside it, is what puts the two on one line.
    <span className="ml-auto shrink-0 text-xs leading-relaxed">
      <span aria-hidden="true" className={`font-medium tabular-nums ${tone}`}>
        {length} / {max}
      </span>
      <span id={id} role="status" className="sr-only">
        {label(spoken, max)}
      </span>
    </span>
  )
}
