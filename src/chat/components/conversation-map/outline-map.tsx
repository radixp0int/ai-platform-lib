import { useEffect, useRef } from 'react'
import { IconButton } from '../../../primitives/icon-button'
import { MinimapIcon, MinusIcon } from '../../../primitives/icons'
import { turnInView } from './geometry'
import { metaOf } from './labels'
import type { MapViewProps } from './types'

export type OutlineDockProps = Pick<
  MapViewProps,
  'turns' | 'geometry' | 'current' | 'onJump' | 'labels'
> & {
  /** Folds the outline to its handle. */
  onMinimize: () => void
  className?: string
}

/**
 * The conversation map as a list: each question the reader asked, in order, in
 * a panel beside the chat. The one being read is marked, the others on screen
 * are tinted, and the list follows the thread as it scrolls.
 *
 * Place it beside the thread, full height; it brings its own width.
 */
export function OutlineDock({
  turns,
  geometry,
  current,
  onJump,
  labels,
  onMinimize,
  className = '',
}: OutlineDockProps) {
  const list = useRef<HTMLDivElement>(null)

  // Keep the turn being read in view, by moving the list itself: scrolling an
  // element into view would move every scroller above it as well.
  useEffect(() => {
    const box = list.current
    const row = box?.querySelector<HTMLElement>('[aria-current="step"]')
    if (!box || !row) return
    const b = box.getBoundingClientRect()
    const r = row.getBoundingClientRect()
    if (r.bottom > b.bottom - 8) box.scrollTop += r.bottom - b.bottom + 16
    else if (r.top < b.top + 8) box.scrollTop -= b.top - r.top + 16
  }, [current])

  return (
    <aside
      aria-label={labels.outlineTitle}
      className={`w-[300px] flex-none flex-col border-l border-line bg-panel-solid ${className}`}
    >
      <div className="flex flex-none items-center gap-2 py-4 pr-3.5 pl-[18px]">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-body font-extrabold text-ink-strong">{labels.outlineTitle}</span>
          <span className="text-ui-xs text-ink-soft">{labels.outlineCount(turns.length)}</span>
        </div>
        <IconButton size="sm" aria-label={labels.minimizeOutline} onClick={onMinimize}>
          <MinusIcon width={18} height={18} />
        </IconButton>
      </div>
      <div ref={list} className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        <ol className="flex flex-col gap-0.5">
          {turns.map((turn, i) => {
            const here = i === current
            const seen = turnInView(geometry, i)
            return (
              <li key={turn.id} className="relative">
                {/* Center each segment between markers, leaving a gap at both ends. */}
                {i < turns.length - 1 && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute top-8 -bottom-2.5 left-4.5 w-0.5 -translate-x-1/2 bg-line"
                  />
                )}
                <button
                  type="button"
                  aria-current={here ? 'step' : undefined}
                  onClick={() => onJump(i)}
                  className={`flex w-full items-start gap-3 rounded-control px-2.5 py-2.5 text-left transition-colors ${
                    here ? 'bg-accent/12' : seen ? 'bg-accent/5' : 'hover:bg-tint/8'
                  }`}
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 size-4 flex-none rounded-full border-2 ${
                      here
                        ? 'border-accent bg-accent'
                        : seen
                          ? 'border-accent bg-panel-solid'
                          : 'border-ink-soft/60 bg-panel-solid'
                    }`}
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={`line-clamp-2 text-sm leading-snug text-ink-strong ${here ? 'font-extrabold' : 'font-bold'}`}
                    >
                      {turn.question}
                    </span>
                    <span className="text-ui-xs text-ink-soft">{metaOf(turn, labels)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </aside>
  )
}

/** The outline folded away: one button, to put in the thread's top corner. */
export function OutlineHandle({
  onClick,
  label,
  className = '',
}: {
  /** Brings the outline back. */
  onClick: () => void
  /** Accessible name of the handle. */
  label: string
  className?: string
}) {
  return (
    <IconButton
      shape="rounded"
      aria-label={label}
      onClick={onClick}
      className={`border border-line bg-panel-solid/90 ${className}`}
    >
      <MinimapIcon width={18} height={18} />
    </IconButton>
  )
}
