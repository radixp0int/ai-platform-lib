import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowDownIcon,
  ArrowToTopIcon,
  CopyIcon,
  DotsIcon,
  GripIcon,
  PencilIcon,
  SendIcon,
  TrashIcon,
  XIcon,
} from '../../../../primitives/icons'
import { IconButton } from '../../../../primitives/icon-button'
import { keyLabels } from '../../../../lib/keyLabels'
import type { QueueRowProps } from '../types'

/**
 * One queued message.
 *
 * Every control is rendered at all times and revealed with opacity — a row
 * whose buttons appear by *mounting* would resize under the pointer on hover,
 * which is the exact class of movement this whole dock exists to stop.
 */
export function QueueRow({
  className = '',
  item,
  index,
  total,
  next,
  held,
  planning = false,
  simple = false,
  busy,
  compact,
  minimized,
  onSendNow,
  onEdit,
  onEditing,
  onMove,
  onRemove,
  onPull,
  onFocusSibling,
  registerRef,
}: QueueRowProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(item.text)
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropping, setDropping] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuTriggerRef = useRef<HTMLButtonElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const rowRef = useRef<HTMLLIElement>(null)

  // Close on outside click. composedPath() (not contains()) because inside the
  // widget's shadow root, events reaching the document are retargeted to the
  // shadow host and contains() would always fail.
  useEffect(() => {
    if (!menuOpen) return
    const close = (e: MouseEvent) => {
      if (menuRef.current && !e.composedPath().includes(menuRef.current)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  // A menu button opens onto its first item: role="menu" promises keyboard
  // navigation, and a menu you can only reach with a mouse does not keep it.
  useEffect(() => {
    if (!menuOpen) return
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus()
  }, [menuOpen])

  useEffect(() => {
    if (!editing) return
    const el = textareaRef.current
    if (!el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [editing])

  // Say so while the editor is open: if this is the next message to run, the
  // queue waits for Save or Cancel. Closing, or going away mid-edit (Clear all,
  // a send from elsewhere), lets it carry on.
  useEffect(() => {
    if (!editing) return
    onEditing?.(item.id)
    return () => onEditing?.(null)
  }, [editing, item.id, onEditing])

  // An edit started elsewhere rewrote this message underneath us.
  useEffect(() => {
    if (!editing) setDraft(item.text)
  }, [item.text, editing])

  const startEdit = () => {
    // Simple edits in the composer: the message goes back to the box and out of
    // the queue, and sending it queues it again.
    if (simple && onPull) {
      onPull(item.id)
      return
    }
    setDraft(item.text)
    setEditing(true)
    setMenuOpen(false)
  }
  const closeEdit = () => {
    setEditing(false)
    // The editing row has no tabindex; focus it once the resting one is back.
    requestAnimationFrame(() => rowRef.current?.focus())
  }
  const commit = () => {
    closeEdit()
    if (draft.trim() !== item.text) onEdit(item.id, draft)
  }
  const cancel = () => {
    setDraft(item.text)
    closeEdit()
  }

  const fileNames = item.attachments?.map((attachment) => attachment.name).join(', ')
  // A message that has only files is known by their names.
  const summary = item.text || fileNames

  // The reply has ended and this is the one that was about to go: the queue is
  // holding it back for the reader, and the editor should say why.
  const waiting = next && !busy && !held && !planning

  if (editing) {
    return (
      <li
        ref={rowRef}
        className={`rounded-control border border-accent/70 bg-panel-solid px-2.5 py-2 ring-3 ring-accent/15 ${className}`}
      >
        <label htmlFor={`queued-${item.id}`} className="sr-only">
          Edit queued message
        </label>
        <textarea
          id={`queued-${item.id}`}
          ref={textareaRef}
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              commit()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              cancel()
            }
          }}
          className="w-full resize-none bg-transparent text-ui-sm leading-snug text-ink-strong outline-none"
        />
        <div className="mt-1.5 flex items-center gap-2">
          <span className="flex-1 text-label text-ink-soft">
            {waiting
              ? 'The reply has ended. Save or Cancel sends this message.'
              : 'Enter saves · Esc cancels'}
          </span>
          <button
            type="button"
            onClick={cancel}
            className="rounded-control px-2 py-1 text-label font-semibold text-ink-soft transition hover:bg-tint/8 hover:text-ink-strong"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={commit}
            className="rounded-control bg-brand-solid px-2.5 py-1 text-label font-bold text-on-brand-solid transition hover:brightness-95"
          >
            Save
          </button>
        </div>
      </li>
    )
  }

  return (
    <li
      ref={(el) => {
        rowRef.current = el
        registerRef(item.id, el)
      }}
      tabIndex={0}
      aria-label={`Queued message ${index + 1} of ${total}: ${summary}`}
      aria-keyshortcuts={simple ? 'Enter Backspace' : 'Enter Backspace Alt+ArrowUp Alt+ArrowDown'}
      onDragOver={(e) => {
        if (simple || !e.dataTransfer.types.includes('text/queued-id')) return
        e.preventDefault()
        setDropping(true)
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={(e) => {
        setDropping(false)
        if (simple) return
        const dragged = Number(e.dataTransfer.getData('text/queued-id'))
        if (!dragged || dragged === item.id) return
        e.preventDefault()
        onMove(dragged, index)
      }}
      onKeyDown={(e) => {
        // Only when the row itself holds focus. Without this, Enter on the
        // Send now button would also open the editor, and an arrow key inside
        // the menu would walk the queue behind it.
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter') {
          e.preventDefault()
          startEdit()
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
          e.preventDefault()
          onRemove(item.id)
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault()
          const up = e.key === 'ArrowUp'
          // Simple has nothing to reorder with, so Alt+arrow does nothing there.
          if (e.altKey) {
            if (!simple) onMove(item.id, up ? 'up' : 'down')
          } else onFocusSibling(index, up ? -1 : 1)
        } else if (e.key === 'Escape') {
          rowRef.current?.blur()
        }
      }}
      className={`group/row relative flex items-center gap-1.5 rounded-control py-1 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-accent/25 ${
        dropping ? 'bg-chip' : 'hover:bg-tint/5 focus-visible:bg-tint/5'
      } ${className}`}
    >
      {/* The ember edge is the promise that this one runs next. */}
      <span
        aria-hidden
        className={`absolute top-1 bottom-1 -left-px w-[3px] rounded-full ${
          next ? 'bg-marker' : 'bg-transparent'
        }`}
      />

      <span className="w-2 shrink-0" aria-hidden />

      <div className={`min-w-0 flex-1 ${held ? 'opacity-60' : ''}`}>
        {/* Clicking the text is how a message is edited: no pencil to find. The
            row's own Enter key does the same for the keyboard. */}
        <p
          onClick={startEdit}
          title="Click to edit"
          className={`cursor-text text-ui-sm leading-snug hover:underline hover:decoration-ink-soft hover:decoration-dotted hover:underline-offset-3 ${
            next ? 'font-semibold text-ink-strong' : 'text-ink'
          } truncate`}
        >
          {summary}
        </p>
        {item.text && fileNames && <p className="truncate text-xs text-ink-soft">{fileNames}</p>}
      </div>

      {/* Inline actions are the full-width app's affordance. Compact gets the
          same actions one tap deeper, in the menu — at the widget's 440px a
          row of three buttons still leaves nothing for the message itself. */}
      {!compact && !minimized && !simple && (
        <span
          className={`flex shrink-0 items-center gap-0.5 transition-opacity ${
            next
              ? 'opacity-100'
              : 'opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100'
          }`}
        >
          {next && (
            <IconButton
              size="sm"
              shape="rounded"
              onClick={() => onSendNow(item.id)}
              aria-label={`Send message ${index + 1} now, interrupting the current reply`}
              title={`Send now (${keyLabels.mod}${keyLabels.enter})`}
              className="border border-accent/30 text-accent-fg hover:text-accent-fg"
            >
              <SendIcon width={13} height={13} />
            </IconButton>
          )}
          {/* The only part of the row that drags, so a press on the text is
              always an edit and never the start of a drag. A span, not a
              button: Firefox does not start a drag from a button. */}
          <span
            draggable
            aria-hidden
            title="Drag to reorder"
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/queued-id', String(item.id))
              // What the reader carries is the row, not its small handle.
              if (rowRef.current) e.dataTransfer.setDragImage?.(rowRef.current, 16, 16)
            }}
            className="inline-grid size-8 shrink-0 cursor-grab place-items-center rounded-control text-ink-soft transition hover:bg-tint/8 hover:text-ink-strong"
          >
            <GripIcon width={13} height={13} />
          </span>
        </span>
      )}

      {/* Every row but the first carries its own trash, dimmed at rest rather
          than hidden: dropping a queued question is the commonest edit here,
          and it was the one thing a menu kept from view. It is also the single
          inline control compact density can afford. The row that runs next is
          the exception — a one-click remove has no business sitting beside
          Send now, so there it stays in the menu. */}
      {(simple || !next) && !minimized && (
        <IconButton
          size="sm"
          shape="rounded"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove queued message ${index + 1}`}
          title={`Remove (${keyLabels.backspace})`}
          className="opacity-60 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 hover:text-danger-fg"
        >
          {simple ? <XIcon width={13} height={13} /> : <TrashIcon width={13} height={13} />}
        </IconButton>
      )}

      {!minimized && !simple && (
        <div ref={menuRef} className="relative shrink-0">
          <IconButton
            ref={menuTriggerRef}
            size="sm"
            shape="rounded"
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`More options for queued message ${index + 1}`}
            title="More"
            className={
              next || menuOpen
                ? ''
                : 'opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100'
            }
          >
            <DotsIcon width={13} height={13} />
          </IconButton>

          {menuOpen && (
            <div
              role="menu"
              aria-label={`Options for queued message ${index + 1}`}
              onKeyDown={(e) => {
                if (e.key === 'Escape' || e.key === 'Tab') {
                  setMenuOpen(false)
                  if (e.key === 'Escape') {
                    e.stopPropagation()
                    menuTriggerRef.current?.focus()
                  }
                  return
                }
                if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
                e.preventDefault()
                e.stopPropagation()
                const items = Array.from(
                  e.currentTarget.querySelectorAll<HTMLButtonElement>(
                    '[role="menuitem"]:not(:disabled)',
                  ),
                )
                if (items.length === 0) return
                const tree = e.currentTarget.getRootNode() as Document | ShadowRoot
                const at = items.indexOf(tree.activeElement as HTMLButtonElement)
                const delta = e.key === 'ArrowDown' ? 1 : -1
                items[(at + delta + items.length) % items.length].focus()
              }}
              className="absolute right-0 bottom-full z-30 mb-1 w-56 overflow-hidden rounded-control border border-line bg-panel-solid p-1.5 shadow-xl shadow-(color:--shadow-menu)"
            >
              {compact && (
                <MenuItem
                  icon={<SendIcon width={14} height={14} />}
                  label="Send now"
                  hint={`${keyLabels.mod}${keyLabels.enter}`}
                  detail="Interrupts the reply in progress"
                  onClick={() => {
                    setMenuOpen(false)
                    onSendNow(item.id)
                  }}
                />
              )}
              <MenuItem
                icon={<PencilIcon width={14} height={14} />}
                label="Edit"
                hint={keyLabels.enter}
                onClick={startEdit}
              />
              {/* Reordering is the handle's job at full width, and ⌥↑ ⌥↓ from the
                  keyboard. Where there is no handle (compact) or no mouse to drag
                  it with (touch, where the browser's drag is unreliable and a
                  drag alone fails WCAG 2.2 SC 2.5.7), these stay. */}
              <MenuItem
                className={compact ? '' : 'pointer-fine:hidden'}
                icon={<ArrowToTopIcon width={14} height={14} />}
                label="Move to front"
                hint={`${keyLabels.alt}↑`}
                disabled={index === 0}
                onClick={() => {
                  setMenuOpen(false)
                  onMove(item.id, 'front')
                }}
              />
              <MenuItem
                className={compact ? '' : 'pointer-fine:hidden'}
                icon={<ArrowDownIcon width={14} height={14} />}
                label="Move down"
                hint={`${keyLabels.alt}↓`}
                disabled={index === total - 1}
                onClick={() => {
                  setMenuOpen(false)
                  onMove(item.id, 'down')
                }}
              />
              <MenuItem
                icon={<CopyIcon width={14} height={14} />}
                label="Copy text"
                onClick={() => {
                  setMenuOpen(false)
                  navigator.clipboard?.writeText(item.text)
                }}
              />
              {/* Only the first row: every other one wears its trash on the
                  row itself, and the same action twice in reach is noise. */}
              {next && (
                <>
                  <div className="my-1 h-px bg-line" />
                  <MenuItem
                    icon={<TrashIcon width={14} height={14} />}
                    label="Remove"
                    hint={keyLabels.backspace}
                    danger
                    onClick={() => {
                      setMenuOpen(false)
                      onRemove(item.id)
                    }}
                  />
                </>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function MenuItem({
  icon,
  label,
  hint,
  detail,
  danger = false,
  disabled = false,
  className = '',
  onClick,
}: {
  icon: ReactNode
  label: string
  hint?: string
  detail?: string
  danger?: boolean
  disabled?: boolean
  className?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-start gap-2.5 rounded-control px-2.5 py-1.5 text-left transition hover:bg-tint/8 disabled:pointer-events-none disabled:opacity-35 ${
        danger ? 'text-danger-fg' : 'text-ink-strong'
      } ${className}`}
    >
      <span className={`mt-px shrink-0 ${danger ? 'text-danger-fg' : 'text-ink-soft'}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-ui-sm font-medium">{label}</span>
        {detail && <span className="block text-label leading-tight text-ink-soft">{detail}</span>}
      </span>
      {hint && (
        <span className="shrink-0 text-label font-bold whitespace-nowrap text-ink-soft">
          {hint}
        </span>
      )}
    </button>
  )
}
