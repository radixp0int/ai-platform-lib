import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { useBox } from '../chart-kit'
import type { LineBrush } from './types'

/** Which part of the window is being moved. */
type Grip = 'start' | 'end' | 'window'

type Span = [number, number]

/** The furthest an arrow moves the window, as a fraction of the whole; Page Up and Down go ten times it. */
const STEP = 0.01

/** A handle's target in px (WCAG 2.5.8), and the least left between the two to take the window by. */
const TARGET = 24
const GRAB = 16
/** A handle's mark, and how far the mark straddles its end of the window. */
const PILL = 8

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** A window that lies inside the whole and is no narrower than `least`. */
function settle([from, to]: readonly [number, number], least: number): Span {
  const a = Number.isFinite(from) ? clamp(from, 0, 1 - least) : 0
  const b = Number.isFinite(to) ? clamp(to, a + least, 1) : 1
  return [a, b]
}

/** `span` with one grip moved by `by`, a fraction of the whole. */
function moved([from, to]: Span, grip: Grip, by: number, least: number): Span {
  if (grip === 'start') return [clamp(from + by, 0, to - least), to]
  if (grip === 'end') return [from, clamp(to + by, from + least, 1)]
  const width = to - from
  const at = clamp(from + by, 0, 1 - width)
  return [at, at + width]
}

const percent = (v: number) => `${Math.round(v * 100)}%`

/** A fraction as a CSS length, fine enough for a window of one day in years. */
const length = (v: number) => `${(v * 100).toFixed(3)}%`

/**
 * The left edge of each handle's target, in px. Each sits mostly outside its
 * end, and they stay far enough apart that a window of any width can be taken
 * between them. The right one never passes the strip's end; the left one may
 * reach into the y axis's room.
 */
function handles(from: number, to: number, width: number): [number, number] {
  const middle = ((from + to) / 2) * width
  const half = Math.max(((to - from) * width - PILL) / 2, GRAB / 2)
  const start = clamp(middle - half - TARGET, -TARGET, width - TARGET - GRAB)
  return [start, clamp(middle + half, start + TARGET + GRAB, width)]
}

/** The whole span drawn small, filling the strip. */
function overviewPath(values: readonly number[]): string {
  const top = values.reduce((max, v) => (Number.isFinite(v) && v > max ? v : max), 0) || 1
  const last = Math.max(1, values.length - 1)
  // A missing value breaks the line, as it does in the chart above.
  let pen = 'M'
  return values
    .map((v, k) => {
      if (!Number.isFinite(v)) {
        pen = 'M'
        return ''
      }
      const at = `${pen}${((k / last) * 100).toFixed(2)},${(100 - (Math.max(0, v) / top) * 90).toFixed(2)}`
      pen = 'L'
      return at
    })
    .join('')
}

/**
 * A strip under a chart: the whole span drawn small, with a window over the
 * part the chart shows. Drag the window to move it and its ends to resize it,
 * or press the strip to bring the window there. Each is a slider for the keys.
 * The window moves as it is dragged; the chart is told when it is let go.
 */
export function RangeBrush({
  overview,
  window,
  onWindowChange,
  minWindow = 0.01,
  formatPosition = percent,
  label = 'Range shown',
  startLabel = 'Start of range',
  endLabel = 'End of range',
  style,
}: LineBrush & { style?: CSSProperties }) {
  const least = clamp(minWindow, 0.001, 1)
  const given = settle(window, least)
  const [draft, setDraft] = useState<Span | null>(null)
  const drag = useRef<{ grip: Grip; x: number; from: Span; to: Span } | null>(null)
  const [track, box] = useBox<HTMLDivElement>()
  const [from, to] = draft ?? given
  // Until it is measured the strip is taken to be this wide.
  const width = box.width || 600
  const [startAt, endAt] = handles(from, to, width)
  /** Where a handle's mark goes inside it, to sit on its end of the window. */
  const mark = (end: number, at: number) => clamp(end * width - at - PILL / 2, 0, TARGET - PILL)

  const commit = (next: Span) => {
    if (next[0] !== given[0] || next[1] !== given[1]) onWindowChange(next)
  }

  const down = (e: PointerEvent<HTMLDivElement>) => {
    const rect = track.current?.getBoundingClientRect()
    if (!rect?.width || e.button > 0) return
    const grip = (e.target as HTMLElement).closest<HTMLElement>('[data-grip]')?.dataset.grip as
      Grip | undefined
    // A press on the bare strip brings the window's middle to it, and then drags it.
    const at = (e.clientX - rect.left) / rect.width
    const start = grip ? given : moved(given, 'window', at - (given[0] + given[1]) / 2, least)
    drag.current = { grip: grip ?? 'window', x: e.clientX, from: start, to: start }
    setDraft(start)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    e.preventDefault()
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const held = drag.current
    const width = track.current?.getBoundingClientRect().width
    if (!held || !width) return
    held.to = moved(held.from, held.grip, (e.clientX - held.x) / width, least)
    setDraft(held.to)
  }
  const up = () => {
    const held = drag.current
    if (!held) return
    drag.current = null
    setDraft(null)
    commit(held.to)
  }
  const cancel = () => {
    drag.current = null
    setDraft(null)
  }

  const key = (grip: Grip) => (e: KeyboardEvent<HTMLDivElement>) => {
    // Finer under a narrow window, so no part of the span is stepped over.
    const step = Math.min(STEP, (given[1] - given[0]) / 10)
    const by: Record<string, number> = {
      ArrowLeft: -step,
      ArrowDown: -step,
      ArrowRight: step,
      ArrowUp: step,
      PageDown: -step * 10,
      PageUp: step * 10,
      Home: -1,
      End: 1,
    }
    if (!(e.key in by)) return
    e.preventDefault()
    e.stopPropagation()
    commit(moved(given, grip, by[e.key], least))
  }
  const slider = (grip: Grip, name: string, value: number, text: string) => ({
    role: 'slider',
    tabIndex: 0,
    'data-grip': grip,
    'aria-label': name,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': Math.round(value * 100),
    'aria-valuetext': text,
    onKeyDown: key(grip),
  })
  const handle = 'absolute inset-y-0 w-6 cursor-ew-resize rounded-control'
  const pill = 'absolute top-1/2 h-5 w-2 -translate-y-1/2 rounded-full bg-accent'

  return (
    <div
      ref={track}
      data-brush
      // The margin holds the right handle when the window is at the end.
      className="relative mr-6 h-11 shrink-0 cursor-pointer touch-none rounded-control border border-line select-none"
      style={style}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none block h-full w-full"
      >
        <path
          d={overviewPath(overview)}
          fill="none"
          stroke="var(--ink-soft)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div
        className="absolute -inset-y-px cursor-grab rounded-control border border-accent bg-accent/10"
        style={{ left: length(from), width: length(to - from) }}
        {...slider('window', label, from, `${formatPosition(from)} to ${formatPosition(to)}`)}
      />
      {/* What takes hold of a window too narrow to press. */}
      <div
        aria-hidden="true"
        data-grip="window"
        className="absolute inset-y-0 cursor-grab"
        style={{ left: startAt + TARGET, width: endAt - startAt - TARGET }}
      />
      <div
        className={handle}
        style={{ left: startAt }}
        {...slider('start', startLabel, from, formatPosition(from))}
      >
        <span className={pill} style={{ left: mark(from, startAt) }} />
      </div>
      <div
        className={handle}
        style={{ left: endAt }}
        {...slider('end', endLabel, to, formatPosition(to))}
      >
        <span className={pill} style={{ left: mark(to, endAt) }} />
      </div>
    </div>
  )
}
