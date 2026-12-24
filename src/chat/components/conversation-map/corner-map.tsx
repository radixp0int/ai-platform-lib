import { useState, type KeyboardEvent } from 'react'
import { IconButton } from '../../../primitives/icon-button'
import { MinimapIcon, MinusIcon } from '../../../primitives/icons'
import { MiniPage } from './mini-page'
import type { MapViewProps } from './types'

export type CornerMapProps = MapViewProps & {
  /** Whether it is kept open. */
  pinned: boolean
  /** Called when the reader pins the map open or lets it go. */
  onPinnedChange: (pinned: boolean) => void
  className?: string
}

/**
 * The conversation map as a handle in a corner. Point at it, or tab to it, and
 * the chat in miniature opens beneath; move away and it closes. A click keeps
 * it open (`pinned`), and its minus, the handle again, or Escape folds it back.
 *
 * Position it in the thread's top right corner yourself with `className` (it
 * needs `absolute` or `fixed`, or a place in the flow): it takes no place of its
 * own. The open map hangs from the handle's right edge and its question card
 * opens to the left, so both stay on screen at that edge.
 */
export function CornerMap({ pinned, onPinnedChange, className = '', ...view }: CornerMapProps) {
  const { labels } = view
  const [near, setNear] = useState(false)
  // After a minimize the pointer is still over the handle; stay folded until it leaves.
  const [quiet, setQuiet] = useState(false)
  const open = pinned || near

  const minimize = () => {
    onPinnedChange(false)
    setNear(false)
    setQuiet(true)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) minimize()
  }

  return (
    <div
      role="group"
      aria-label={labels.name}
      onPointerEnter={() => !quiet && setNear(true)}
      onPointerLeave={() => {
        setNear(false)
        setQuiet(false)
      }}
      onFocus={() => !quiet && setNear(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setNear(false)
      }}
      onKeyDown={onKeyDown}
      className={className}
    >
      <div className="relative">
        <IconButton
          shape="rounded"
          active={pinned}
          aria-expanded={open}
          aria-pressed={pinned}
          aria-label={pinned ? labels.handlePinned : labels.handleOpen}
          onClick={() => (pinned ? minimize() : onPinnedChange(true))}
          className="border border-line bg-panel-solid/90"
        >
          <MinimapIcon width={18} height={18} />
        </IconButton>
        {open && (
          <div className="absolute top-11 right-0 flex h-[min(488px,calc(100vh-14rem))] w-42 flex-col rounded-surface border border-line bg-panel-solid p-2 shadow-lg shadow-(color:--shadow-bubble)">
            <div className="flex h-8 flex-none items-center pl-1">
              <span className="flex-1 text-xs font-bold text-ink-soft">
                {pinned ? labels.name : labels.keepOpen}
              </span>
              {pinned && (
                <IconButton size="sm" aria-label={labels.minimize} onClick={minimize}>
                  <MinusIcon width={16} height={16} />
                </IconButton>
              )}
            </div>
            <div className="min-h-0 flex-1">
              <MiniPage {...view} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
