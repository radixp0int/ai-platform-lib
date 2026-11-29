import type { ToastProps } from './types'

const CORNER = 'pointer-events-none fixed right-6 bottom-6 z-40 max-w-[min(24rem,calc(100vw-3rem))]'

const BOTTOM =
  'absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3.5 rounded-xl bg-ink-strong py-2.5 pr-3 pl-4 text-[13px] font-bold text-canvas shadow-lg transition'

/**
 * A short line saying what just happened: "Sync started for Pricing sheets
 * API", "Chat deleted" with an Undo. Keep it mounted and pass it nothing when
 * there is nothing to say: the live region has to exist already for a screen
 * reader to hear the first message. `useToast` holds the message and takes it
 * away again.
 */
export function Toast({ children, action, placement = 'corner' }: ToastProps) {
  const shown = children !== undefined && children !== null && children !== ''
  if (placement === 'bottom') {
    return (
      <div
        role="status"
        className={`${BOTTOM} ${shown ? 'opacity-100' : 'pointer-events-none invisible opacity-0'}`}
      >
        <span>{children}</span>
        {shown && action && (
          <button
            type="button"
            onClick={action.onClick}
            className="rounded-md bg-white/15 px-2 py-1 text-[12.5px] font-extrabold dark:bg-black/10"
          >
            {action.label}
          </button>
        )}
      </div>
    )
  }
  return (
    <div role="status" className={CORNER}>
      {shown && (
        <p
          className={`rounded-control border border-line bg-panel-solid px-3.5 py-2.5 text-[13px] font-bold text-ink-strong shadow-lg shadow-(color:--shadow-menu) ${action ? 'flex items-center gap-3.5' : ''}`}
        >
          {children}
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className="pointer-events-auto font-extrabold text-brand-fg hover:underline"
            >
              {action.label}
            </button>
          )}
        </p>
      )}
    </div>
  )
}
