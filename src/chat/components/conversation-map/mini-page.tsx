import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { MapShape } from '../../engine/conversation-map'
import { timeOf } from './labels'
import { turnAt, turnSpan, viewSpan } from './geometry'
import type { MapViewProps } from './types'

const LINES = 'repeating-linear-gradient(to bottom, currentColor 0 2px, transparent 2px 5px)'
const LIST = 'repeating-linear-gradient(to bottom, currentColor 0 2px, transparent 2px 6px)'
const BARS: [number, number][] = [
  [0, 30],
  [17, 55],
  [34, 40],
  [51, 75],
  [68, 50],
  [85, 95],
]

/** How much of a turn's height each block takes, against the others. */
const WEIGHT: Record<MapShape, number> = { p: 2, quote: 2, table: 3, list: 3, chart: 3, code: 2 }

/** One block of an answer, drawn small: lines of text, a grid, bars, a dark box. */
function Shape({ kind }: { kind: MapShape }) {
  const style: CSSProperties = { flex: `${WEIGHT[kind]} 1 0` }
  const base = 'block min-h-0 w-full text-ink-soft/35'
  if (kind === 'code')
    return <span style={style} className={`${base} rounded-xs bg-ink-strong/70`} />
  if (kind === 'table')
    return (
      <span
        style={{
          ...style,
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0 4px, currentColor 4px 5px)',
        }}
        className={`${base} rounded-xs border border-current`}
      />
    )
  if (kind === 'chart')
    return (
      <span
        style={{
          ...style,
          backgroundImage: BARS.map(
            ([x, h]) =>
              `linear-gradient(var(--color-accent), var(--color-accent)) ${x}% 100% / 13% ${h}% no-repeat`,
          ).join(','),
        }}
        className={`${base} opacity-50`}
      />
    )
  if (kind === 'list')
    return (
      <span
        style={{
          ...style,
          backgroundImage: `${LIST}, ${LIST}`,
          backgroundSize: 'calc(100% - 8px) 100%, 3px 100%',
          backgroundPosition: '8px 0, 0 0',
          backgroundRepeat: 'no-repeat',
        }}
        className={base}
      />
    )
  if (kind === 'quote')
    return (
      <span
        style={{
          ...style,
          backgroundImage: LINES,
          backgroundSize: 'calc(100% - 6px) 100%',
          backgroundPosition: '6px 0',
          backgroundRepeat: 'no-repeat',
        }}
        className={`${base} border-l-2 border-accent/50`}
      />
    )
  return <span style={{ ...style, backgroundImage: LINES }} className={base} />
}

/**
 * The conversation in miniature, drawn to scale: each question a small bubble,
 * each answer its blocks, and a window over what is on screen. Press or drag on
 * it to scroll there; point at a turn to read its question.
 *
 * It fills its parent, so the parent sets its size. The arrow keys step between
 * questions.
 */
export function MiniPage({
  className = '',
  turns,
  geometry,
  current,
  onJump,
  onScrub,
  labels,
}: MapViewProps) {
  const [hover, setHover] = useState<number | null>(null)
  const dragging = useRef(false)

  const ratioOf = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return box.height > 0 ? Math.min(Math.max((e.clientY - box.top) / box.height, 0), 1) : 0
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp') onJump(Math.max(current - 1, 0))
    else if (e.key === 'ArrowDown') onJump(Math.min(current + 1, turns.length - 1))
    else if (e.key === 'Home') onJump(0)
    else if (e.key === 'End') onJump(turns.length - 1)
    else return
    e.preventDefault()
  }

  const view = viewSpan(geometry)
  const card = hover === null ? null : turns[hover]
  const cardAt = hover === null ? { start: 0, size: 0 } : turnSpan(geometry, hover)
  const cardPos = Math.min(Math.max(cardAt.start + cardAt.size / 2, 0), 100)

  return (
    <div
      role="group"
      aria-label={labels.name}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={`relative h-full cursor-pointer touch-none rounded-control select-none ${className}`}
      onPointerDown={(e) => {
        dragging.current = true
        setHover(turnAt(geometry, ratioOf(e)))
        e.currentTarget.setPointerCapture?.(e.pointerId)
        onScrub(ratioOf(e))
      }}
      onPointerMove={(e) => {
        const ratio = ratioOf(e)
        setHover(turnAt(geometry, ratio))
        if (dragging.current) onScrub(ratio, true)
      }}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      onPointerLeave={() => {
        dragging.current = false
        setHover(null)
      }}
    >
      {turns.map((turn, i) => {
        const { start, size } = turnSpan(geometry, i)
        return (
          <div
            key={turn.id}
            aria-hidden
            style={{ top: `${start}%`, height: `${size}%` }}
            className="absolute inset-x-0 flex flex-col gap-[3px] overflow-hidden px-0.5 pb-[5px]"
          >
            <span
              className={`h-[7px] w-[56%] flex-none self-end rounded-full ${i === current ? 'bg-accent' : 'bg-ink-soft/40'}`}
            />
            <span className="flex min-h-0 flex-1 flex-col gap-[3px]">
              {turn.shapes.map((kind, k) => (
                <Shape key={k} kind={kind} />
              ))}
            </span>
          </div>
        )
      })}
      <span
        aria-hidden
        style={{ top: `${view.start}%`, height: `${view.size}%` }}
        className="pointer-events-none absolute -inset-x-1 min-h-4 rounded-md border-[1.5px] border-accent bg-accent/10"
      />
      {card && (
        <div
          role="tooltip"
          style={{ top: `${cardPos}%`, transform: `translateY(-${cardPos}%)` }}
          className="pointer-events-none absolute right-full z-20 mr-5 flex w-72 flex-col gap-0.5 rounded-control border border-line bg-panel-solid px-3.5 py-2.5 shadow-lg shadow-(color:--shadow-bubble)"
        >
          <span className="text-xs font-bold tracking-wide text-brand-fg">
            {[labels.question((hover ?? 0) + 1, turns.length), timeOf(card.at)]
              .filter(Boolean)
              .join(' · ')}
          </span>
          <span className="line-clamp-2 text-ui-xs leading-snug font-bold text-ink-strong">
            {card.question}
          </span>
          <span className="text-xs text-ink-soft">{labels.answer(labels.kinds[card.kind])}</span>
        </div>
      )}
    </div>
  )
}
