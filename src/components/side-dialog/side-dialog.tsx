import { useEffect, useId, useRef } from 'react'
import { IconButton } from '../../primitives/icon-button'
import { XIcon } from '../../primitives/icons'
import type { SideDialogProps } from './types'
import { useScrollRegion } from '../../hooks/useScrollRegion'
/** A modal panel that opens from the side of the page, with a title, scrolling content and a
 * footer. */
export function SideDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  closeLabel = `Close ${title.toLowerCase()}`,
  width = '26rem',
  className = '',
}: SideDialogProps) {
  const close = () => onOpenChange?.(false)
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const body = useScrollRegion({ 'aria-labelledby': id })
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      // React bubbles `close` from a dialog nested in this one; and closing
      // because `open` went false is not a dismissal to report.
      onClose={(e) => e.target === e.currentTarget && open && close()}
      onClick={(e) => e.target === ref.current && close()}
      className="fixed top-1/2 right-4 left-auto m-0 max-w-none -translate-y-1/2 border-0 bg-transparent p-0 backdrop:bg-scrim/25"
    >
      <div
        style={{ width, maxWidth: 'calc(100vw - 2rem)' }}
        className={`ui-glass flex max-h-[calc(100dvh-2rem)] flex-col rounded-dialog ${className}`}
      >
        <header className="flex items-start gap-3 px-5 pt-5 pb-4">
          <div className="min-w-0 flex-1">
            <h2 id={id} className="text-base font-semibold text-ink-strong">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-ui-sm leading-snug text-ink-soft">{description}</p>
            )}
          </div>
          <IconButton size="md" onClick={close} aria-label={closeLabel} title={closeLabel}>
            <XIcon width={16} height={16} />
          </IconButton>
        </header>
        <div
          {...body}
          className="min-h-0 flex-1 overflow-y-auto px-5 pb-3 focus-visible:-outline-offset-2"
        >
          {children}
        </div>
        {footer && <footer className="border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </dialog>
  )
}
