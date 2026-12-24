import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { useOverlayLayer } from '../../hooks/useOverlayLayer'
import type { PopoverProps } from './types'

const GAP = 6
const EDGE = 8

const TABBABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]'

/**
 * The controls Tab stops on inside `root`, in order. `checkVisibility` drops
 * any that CSS hides; jsdom has no such method, so there every one counts.
 */
function tabbables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el.tabIndex >= 0 && (el.checkVisibility?.({ checkVisibilityCSS: true }) ?? true),
  )
}

/** What has focus in `el`'s own tree. Inside a shadow root (the chat widget)
 *  the page only knows that the host has it. */
const focused = (el: Node) => (el.getRootNode() as Document | ShadowRoot).activeElement

/** The anchor, or the first control inside it when it is only a wrapper. */
function focusAnchor(anchor: HTMLElement | null) {
  if (!anchor) return
  const target = anchor.matches(TABBABLE) ? anchor : tabbables(anchor)[0]
  target?.focus()
}

/**
 * A panel anchored to a control: the tenant list, the pinned-pages manager,
 * the account menu, a collapsed menu item's sub-sections.
 *
 * Portalled into the overlay layer for the reason lib/overlay.ts gives —
 * a panel positioned inside a clipped or filtered ancestor loses whatever
 * falls outside that ancestor's box — and placed with fixed coordinates
 * measured from the anchor, re-measured on resize. Closes on Escape and on a
 * press anywhere outside both the panel and its anchor.
 *
 * Being portalled, the panel sits at the end of the page, where Tab from the
 * anchor would never reach it. So opening moves focus in: to a child marked
 * `autoFocus`, else the first control, else the panel itself. Tab past the
 * last control closes it and goes on to whatever follows the anchor;
 * Shift+Tab from the first closes it and goes back to the anchor. If the panel
 * closes while it holds focus, as when a choice is made in it, focus goes back
 * to the anchor rather than being dropped on the page.
 */
export function Popover({
  anchor,
  open,
  onOpenChange,
  onClose,
  label,
  width,
  align = 'start',
  role = 'dialog',
  className = '',
  children,
}: PopoverProps) {
  const close = useCallback(() => {
    if (onOpenChange) onOpenChange(false)
    else onClose?.()
  }, [onOpenChange, onClose])
  const panelRef = useRef<HTMLDivElement>(null)
  const insideMouseDown = useRef<Event | null>(null)
  // Resolved only while open, so the layer re-reads the theme classes each time.
  const layer = useOverlayLayer(open ? anchor : null)
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null)

  useLayoutEffect(() => {
    if (!open || !anchor) return
    const place = () => {
      const r = anchor.getBoundingClientRect()
      const max = window.innerWidth - width - EDGE
      if (align === 'side') {
        setPos({ left: Math.min(r.right + GAP, max), top: r.top })
        return
      }
      if (align === 'above' || align === 'above-end') {
        const left = align === 'above-end' ? r.right - width : r.left
        setPos({
          left: Math.max(EDGE, Math.min(left, max)),
          bottom: window.innerHeight - r.top + GAP,
        })
        return
      }
      const left = align === 'end' ? r.right - width : r.left
      setPos({ left: Math.max(EDGE, Math.min(left, max)), top: r.bottom + GAP })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open, anchor, width, align])

  // Whether focus was last inside the panel. Kept from the open and from
  // `focusin`, neither of which runs when the focused control is removed with
  // the panel, so a close that takes focus with it still reads as "had focus".
  const hadFocus = useRef(false)

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      const path = event.composedPath()
      if (insideMouseDown.current === event) return
      if (anchor && path.includes(anchor)) return
      if (panelRef.current && path.includes(panelRef.current)) return
      close()
    }
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      close()
      focusAnchor(anchor)
    }
    // The path, not the target: from a shadow root the target is only its host.
    const onFocusIn = (event: FocusEvent) => {
      hadFocus.current = !!panelRef.current && event.composedPath().includes(panelRef.current)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('focusin', onFocusIn)
    }
  }, [open, anchor, close])

  // In on open, once the panel is placed: a hidden panel cannot take focus.
  const placed = pos !== null
  useEffect(() => {
    const panel = panelRef.current
    if (!open || !layer || !placed || !panel) return
    // A child with `autoFocus` has it already.
    if (!panel.contains(focused(panel))) (tabbables(panel)[0] ?? panel).focus()
    hadFocus.current = panel.contains(focused(panel))
  }, [open, layer, placed])

  // Back out on close, but only from nowhere: a press on another control
  // has already put focus where it belongs.
  useEffect(() => {
    if (open || !hadFocus.current) return
    hadFocus.current = false
    const active = document.activeElement
    if (!active || active === document.body) focusAnchor(anchor)
  }, [open, anchor])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
      focusAnchor(anchor)
      return
    }
    if (event.key !== 'Tab') return
    const panel = event.currentTarget
    const items = tabbables(panel)
    const active = focused(panel)
    const leaving = event.shiftKey
      ? active === panel || active === items[0]
      : items.length === 0 || active === items[items.length - 1]
    if (!leaving) return
    // Forward, the browser finishes the Tab from the anchor, landing on its
    // next neighbour. Back, the anchor itself is the stop.
    if (event.shiftKey) event.preventDefault()
    focusAnchor(anchor)
    close()
  }

  if (!open || !layer) return null

  return createPortal(
    <div
      ref={panelRef}
      role={role}
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onMouseDownCapture={(event) => {
        insideMouseDown.current = event.nativeEvent
      }}
      style={{
        position: 'fixed',
        left: pos?.left ?? 0,
        top: pos?.bottom === undefined ? (pos?.top ?? 0) : undefined,
        bottom: pos?.bottom,
        width,
        pointerEvents: 'auto',
        // Nothing to show until the first measurement lands.
        visibility: pos ? 'visible' : 'hidden',
      }}
      className={`flex max-h-[calc(100dvh-5rem)] flex-col overflow-y-auto rounded-surface border border-line bg-panel-solid p-2 text-ink shadow-xl shadow-(color:--shadow-menu) focus:outline-none ${className}`}
    >
      {children}
    </div>,
    layer,
  )
}
