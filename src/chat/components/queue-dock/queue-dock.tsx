import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react'
import {
  ClockIcon,
  CollapseVerticalIcon,
  ExpandVerticalIcon,
  PauseIcon,
  PlayIcon,
  QueueIcon,
  TrashIcon,
  XIcon,
} from '../../../primitives/icons'
import { IconButton } from '../../../primitives/icon-button'
import { useUiSize } from '../../../lib/uiSize'
import { QueueRow } from './queue-row'
import type { QueueDockHandle, QueueDockProps } from './types'

/** Rows shown before the dock stops growing and starts counting. */
const MAX_ROWS = 3

/** "3rd", for the ghost row's place in line. */
function ordinal(n: number): string {
  const teens = n % 100
  if (teens >= 11 && teens <= 13) return `${n}th`
  const last = n % 10
  return `${n}${last === 1 ? 'st' : last === 2 ? 'nd' : last === 3 ? 'rd' : 'th'}`
}

/**
 * The send queue, parked on the composer's lip.
 *
 * It lives here rather than in the transcript for one reason: the transcript
 * moves. An answer streaming in pushes everything below it down the page, and
 * a queued message that slides away mid-sentence can't be read, let alone
 * edited. Anchored to the composer, the queue is still — and a message that
 * hasn't run yet stays editable right up to the moment it does.
 */
export function QueueDock({
  className = '',
  items,
  held,
  busy,
  draft = '',
  onSendNow,
  onEdit,
  onEditing,
  onMove,
  onRemove,
  onHold,
  onResume,
  onClear,
  onPull,
  chain,
  queueStyle = 'advanced',
  ref,
}: (QueueDockProps & { ref?: Ref<QueueDockHandle> }) & { className?: string }) {
  const compact = useUiSize() === 'compact'
  const simple = queueStyle === 'simple'
  // Collapsed is this session's business: nothing about the queue outlives a
  // reload, so neither does the way it was folded.
  const [minimized, setMinimized] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const rowRefs = useRef(new Map<number, HTMLLIElement>())
  const listId = useId()

  const registerRef = useCallback((id: number, el: HTMLLIElement | null) => {
    if (el) rowRefs.current.set(id, el)
    else rowRefs.current.delete(id)
  }, [])

  // Several rows can be open at once, and the queue has to wait at whichever of
  // them comes first. So the rows report here, and one id goes up.
  const editing = useRef(new Set<number>())
  const latestItems = useRef(items)
  latestItems.current = items
  const reportEditing = useCallback(() => {
    onEditing?.(latestItems.current.find((q) => editing.current.has(q.id))?.id ?? null)
  }, [onEditing])
  // One callback per row, kept: a row announces itself again when it changes.
  const editingFor = useMemo(() => {
    const rows = new Map<number, (open: number | null) => void>()
    return (id: number) => {
      let row = rows.get(id)
      if (!row) {
        row = (open) => {
          if (open === null) editing.current.delete(id)
          else editing.current.add(id)
          reportEditing()
        }
        rows.set(id, row)
      }
      return row
    }
  }, [reportEditing])
  // Reordering can change which open row is first.
  useEffect(() => {
    if (editing.current.size > 1) reportEditing()
  }, [items, reportEditing])

  useImperativeHandle(ref, () => ({
    focusLast: () => {
      const last = items[items.length - 1]
      if (last) rowRefs.current.get(last.id)?.focus()
    },
  }))

  // Removing the row you were standing on drops focus to the document body,
  // which sends the next Tab back to the top of the page. Catch it and hand
  // focus to whichever row took its place.
  useEffect(() => {
    const live = new Set(items.map((q) => q.id))
    for (const id of rowRefs.current.keys()) if (!live.has(id)) rowRefs.current.delete(id)
    if (document.activeElement !== document.body) return
    const first = items[0]
    if (first) rowRefs.current.get(first.id)?.focus()
  }, [items])

  const focusSibling = useCallback(
    (from: number, delta: -1 | 1) => {
      const target = items[from + delta]
      if (target) rowRefs.current.get(target.id)?.focus()
    },
    [items],
  )

  const planning = chain?.state?.phase === 'planning'
  const running = chain?.state?.phase === 'running' ? chain.state : null
  // A queue keeps its dock to the end: while building it is where the
  // questions go, and on the last one it still says how far along it is.
  if (items.length === 0 && !planning && !running) return null

  // Folded, only the message that runs next is shown. Three rows is where a
  // dock stops being a glance and starts being a list, so the rest wait behind
  // a count until the reader asks for them.
  //
  // Deliberately a cap rather than a scrollbar: a scrolling list would have to
  // clip its own overflow, and a row's menu opens out of the dock's box.
  const cap = minimized ? 1 : showAll ? items.length : MAX_ROWS
  const shown = items.slice(0, cap)
  const hidden = items.length - shown.length
  // Folded, the dock is a glance at what runs next; a preview of something
  // not written yet is not that, so the ghost row waits until it is open.
  // The simple strip has no preview row: it is the short list, nothing more.
  const ghost = minimized || simple ? '' : draft.trim()
  const label = simple ? 'Up next' : compact ? 'In queue' : 'In the queue'
  // Building a queue is a pause, but not one the reader has to be warned
  // about: it looks like a draft, not like something stuck.
  const caution = held && !planning
  const step = running ? Math.min(running.total, Math.max(1, running.total - items.length)) : 0

  return (
    <div
      className={`mb-1.5 rounded-surface border bg-panel-solid transition-colors ${
        caution ? 'border-warning-line' : 'border-line'
      } ${className}`}
    >
      <div
        className={`flex items-center gap-1.5 rounded-t-surface border-b px-2 py-1 ${
          caution ? 'border-warning-line' : 'border-line bg-tint/4'
        }`}
      >
        {/* One live region for the whole state of the queue: how many are
            waiting, and whether anything is going to send. Queueing a message
            or holding the queue is otherwise silent to a screen reader. */}
        <span role="status" className="flex min-w-0 items-center gap-1.5">
          {planning ? (
            <>
              <span className="text-brand-fg" aria-hidden>
                <QueueIcon width={13} height={13} />
              </span>
              <span className="text-xs font-bold text-ink-strong">
                {compact ? 'Building' : 'Building a queue'}
              </span>
              <span className="rounded-control bg-chip px-1.5 text-label-sm font-bold text-chip-fg">
                {items.length}
              </span>
              <span className={`truncate text-label text-ink-soft ${compact ? 'sr-only' : ''}`}>
                Nothing runs until you start it
              </span>
            </>
          ) : (
            <>
              <span className={caution ? 'text-warning' : 'text-brand-fg'} aria-hidden>
                {caution ? (
                  <PauseIcon width={13} height={13} />
                ) : (
                  <ClockIcon width={13} height={13} />
                )}
              </span>
              <span className="text-xs font-bold text-ink-strong">
                {caution ? (simple ? 'Stopped' : 'Paused') : running ? 'Running' : label}
              </span>
              {running ? (
                <>
                  <span className="text-label font-bold text-ink-soft tabular-nums">
                    {step} of {running.total}
                  </span>
                  {!compact && (
                    <span
                      className="h-1 w-14 overflow-hidden rounded-full bg-chip"
                      role="progressbar"
                      aria-label="Queue progress"
                      aria-valuemin={0}
                      aria-valuemax={running.total}
                      aria-valuenow={step}
                    >
                      <span
                        className="block h-full rounded-full bg-accent transition-[width] duration-500"
                        style={{ width: `${(step / running.total) * 100}%` }}
                      />
                    </span>
                  )}
                </>
              ) : (
                <span
                  className={`rounded-control px-1.5 text-label-sm font-bold ${
                    caution ? 'bg-warning/15 text-warning' : 'bg-chip text-chip-fg'
                  }`}
                >
                  {items.length}
                </span>
              )}
              {caution && (
                <span className={`truncate text-label text-ink-soft ${compact ? 'sr-only' : ''}`}>
                  {simple ? 'waiting' : 'Nothing sends until you resume'}
                </span>
              )}
            </>
          )}
        </span>

        <span className="flex-1" />

        {/* Simple: while it runs, the one hint the strip carries; after Stop, the
            two ways out and nothing else. The advanced controls below are what
            this style leaves out. */}
        {simple && !held && (
          <span className={`truncate text-label text-ink-soft ${compact ? 'sr-only' : ''}`}>
            Click a message to edit it
          </span>
        )}
        {simple && held && (
          <>
            <HeaderButton label="Clear" title="Remove every queued message" onClick={onClear} />
            <HeaderButton
              icon={<PlayIcon width={12} height={12} />}
              label="Send them"
              title="Send the queue again, starting with the first message"
              onClick={onResume}
              filled
              iconOnly={compact}
            />
          </>
        )}

        {!simple && (
          <>
            {/* Paused, the way out is the only filled thing in the dock: a queue
                that has stopped should say so and offer one obvious exit. */}
            {planning ? null : held ? (
              <HeaderButton
                icon={<PlayIcon width={12} height={12} />}
                label="Resume"
                title="Resume sending — the queue picks up where it stopped"
                onClick={onResume}
                filled
                iconOnly={compact}
              />
            ) : (
              <HeaderButton
                icon={<PauseIcon width={12} height={12} />}
                label="Pause"
                title="Pause sending — the queue waits until you press Resume"
                onClick={onHold}
                iconOnly={compact}
              />
            )}

            {items.length > 0 && (
              <HeaderButton
                icon={<TrashIcon width={12} height={12} />}
                label="Clear all"
                title="Remove every queued message"
                onClick={onClear}
                iconOnly={compact}
              />
            )}

            {/* Beside Clear, and the last control in the row: the one that changes
                how much room the dock takes rather than what is in it. */}
            <IconButton
              size="sm"
              shape="rounded"
              onClick={() => setMinimized((m) => !m)}
              aria-expanded={!minimized}
              aria-controls={listId}
              aria-label={minimized ? 'Expand the queue' : 'Minimize the next message'}
              title={minimized ? 'Expand' : 'Minimize'}
            >
              {minimized ? (
                <ExpandVerticalIcon width={13} height={13} />
              ) : (
                <CollapseVerticalIcon width={13} height={13} />
              )}
            </IconButton>
          </>
        )}

        {planning && chain && (
          <>
            <IconButton
              size="sm"
              shape="rounded"
              onClick={chain.cancel}
              aria-label="Stop building — questions you added stay queued and paused"
              title="Stop building — questions you added stay queued and paused"
            >
              <XIcon width={13} height={13} />
            </IconButton>
            <button
              type="button"
              onClick={chain.run}
              disabled={items.length === 0}
              aria-label={compact ? 'Run the queue' : undefined}
              title="Run every question in order"
              className={`ml-0.5 flex items-center gap-1 rounded-control bg-brand-solid font-bold text-on-brand-solid transition hover:brightness-110 disabled:bg-tint/15 disabled:text-ink-soft ${
                compact ? 'p-1.5' : 'px-2 py-1 text-xs'
              }`}
            >
              <PlayIcon width={12} height={12} />
              {!compact && 'Run queue'}
            </button>
          </>
        )}
      </div>

      {planning && items.length === 0 && (
        <p className="px-3 py-2.5 text-xs text-ink-soft">
          Type a question below and press Enter to add the first one. They run in order, in this
          chat.
        </p>
      )}

      <ul
        id={listId}
        aria-label="Queued messages"
        className={`flex-col gap-px px-1.5 py-1 ${shown.length ? 'flex' : 'hidden'}`}
      >
        {shown.map((item, i) => (
          <QueueRow
            key={item.id}
            item={item}
            index={i}
            total={items.length}
            next={i === 0}
            held={caution}
            busy={busy}
            planning={planning}
            simple={simple}
            compact={compact}
            minimized={minimized}
            onSendNow={onSendNow}
            onEdit={onEdit}
            onEditing={onEditing && editingFor(item.id)}
            onMove={onMove}
            onRemove={onRemove}
            onPull={onPull}
            onFocusSibling={focusSibling}
            registerRef={registerRef}
          />
        ))}
      </ul>

      {hidden > 0 && (
        <button
          type="button"
          onClick={() => {
            if (minimized) setMinimized(false)
            else setShowAll(true)
          }}
          className="w-full px-3 pb-1.5 text-left text-label font-semibold text-ink-soft transition hover:text-ink-strong"
        >
          {hidden} more queued
        </button>
      )}

      {/* Where the draft will land. No glyph on the send button can say this
          as plainly as the message itself taking its place in the line, and
          it answers the question the button raises — did that go anywhere? —
          before it is asked. Hidden from screen readers: it is the composer's
          own text, and they have it from the composer. */}
      {ghost && (
        <p
          aria-hidden
          className="mx-1.5 mb-1.5 flex items-center gap-2 rounded-control border border-dashed border-line bg-tint/4 py-1.5 pr-2 pl-3 dark:bg-transparent"
        >
          <span className="min-w-0 flex-1 truncate text-ui-sm text-ink-soft">{ghost}</span>
          <span className="shrink-0 text-2xs font-bold tracking-wider text-marker uppercase">
            {ordinal(items.length + 1)}
            {compact ? '' : ' · on Enter'}
          </span>
        </p>
      )}
    </div>
  )
}

/** Header actions: a label at full width, the glyph alone when compact.
 *  `filled` is for the one action that is the way out of a state — Resume —
 *  and only ever one at a time. */
function HeaderButton({
  icon,
  label,
  title,
  onClick,
  filled = false,
  iconOnly = false,
}: {
  icon?: ReactNode
  label: string
  title?: string
  onClick: () => void
  filled?: boolean
  iconOnly?: boolean
}) {
  if (iconOnly) {
    return (
      <IconButton
        size="sm"
        shape="rounded"
        onClick={onClick}
        aria-label={label}
        title={title ?? label}
        className={filled ? 'bg-brand-solid text-on-brand-solid hover:brightness-110' : ''}
      >
        {icon}
      </IconButton>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? label}
      className={`flex items-center gap-1 rounded-control px-1.5 py-1 text-xs font-semibold transition ${
        filled
          ? 'bg-brand-solid text-on-brand-solid hover:brightness-110'
          : 'text-ink-soft hover:bg-tint/8 hover:text-ink-strong'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}
