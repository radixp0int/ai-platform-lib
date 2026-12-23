import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { useAttached } from './use-attached'

/** Room to leave between two labels, in pixels. */
const SPACE = 8

/**
 * How many marks apart labels go so none run together: the widest label and
 * the room beside it, against the room one mark has. One when every label fits.
 */
export function labelStep(widest: number, pitch: number): number {
  return Math.max(1, Math.ceil((widest + SPACE) / pitch))
}

/**
 * The pitch to give `labelStep` when the last label is not centred on its mark but
 * set flush with the mark's far edge, so it stays inside the chart. One wider than
 * its `mark` then hangs back over the marks before it by half the difference, and
 * stands that much nearer the label before: the room each label needs grows by that
 * much, so the pitch counts for less. `pitch` is `mark` and the gap after it.
 */
export function flushPitch(pitch: number, mark: number, widest: number): number {
  const over = Math.max(0, widest - mark) / 2
  return (pitch * (widest + SPACE)) / (widest + SPACE + over)
}

/**
 * Whether mark `c` of `n` is labelled when labels go `step` apart. The last
 * always is, so a label that would sit less than a full step before it is
 * left out rather than crowd it.
 */
export function labelled(c: number, n: number, step: number): boolean {
  return c === n - 1 || (c % step === 0 && n - 1 - c >= step)
}

/**
 * How many marks apart a chart's labels go, measured: the widest label, drawn
 * out of sight in `probe` (a `LabelProbe`), against the room each mark has,
 * which `pitch` reads off `box`. Measured again whenever `box` is resized, so
 * a chart in a narrow panel or a small tile thins its labels instead of
 * running them together.
 *
 * `fallback` until it can measure, and in jsdom, which lays nothing out.
 */
export function useLabelStep(
  box: RefObject<HTMLElement | null>,
  probe: RefObject<HTMLElement | null>,
  n: number,
  pitch: (box: HTMLElement) => number | undefined,
  fallback: number,
): number {
  const [step, setStep] = useState(fallback)
  // The latest reading, so a chart can pass a new function each render.
  const read = useRef(pitch)
  read.current = pitch
  const el = useAttached(box)
  useLayoutEffect(() => {
    if (!el) return
    const measure = () => {
      const room = read.current(el)
      const widest = probe.current?.getBoundingClientRect().width
      setStep(room && widest ? labelStep(widest, room) : fallback)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [el, probe, n, fallback])
  return step
}
