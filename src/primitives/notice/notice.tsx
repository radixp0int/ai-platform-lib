import { DismissButton } from '../icon-button/dismiss-button'
import { TONE_TAG, toneGlyph, toneRole } from '../alert/tone'
import { useUiSize } from '../../lib/uiSize'
import type { NoticeProps, NoticeTone } from './types'

const DANGER = { band: 'border-danger/25 bg-danger/8', ink: 'text-danger-fg' }

const tones: Record<NoticeTone, { band: string; ink: string }> = {
  info: { band: 'border-brand-fg/25 bg-brand-fg/7', ink: 'text-brand-fg' },
  success: { band: 'border-success-line bg-success-surface', ink: 'text-success-fg' },
  warning: { band: 'border-warning-line bg-warning-surface', ink: 'text-warning' },
  danger: DANGER,
  error: DANGER,
}

/**
 * A one-line status band: the whole strip takes the tone, a glyph leads, and
 * an optional tag names the state in words. Sized for a message flow — a
 * conversation, a panel, the top of a list — where a full `Alert` would be
 * too much. One inline action at most; anything needing a list, details or a
 * primary button is an `Alert`. A notice for the whole platform, above the top
 * bar, is a `PlatformBanner`.
 */
export function Notice({
  tone = 'info',
  children,
  label,
  icon,
  action,
  onDismiss,
  dismissLabel = 'Dismiss',
  className = '',
  role = toneRole(tone),
  ...rest
}: NoticeProps) {
  const compact = useUiSize() === 'compact'
  const treatment = tones[tone]

  return (
    <div
      role={role}
      data-tone={tone}
      className={[
        'flex min-w-0 items-start gap-2.5 rounded-surface border',
        treatment.band,
        compact && '[--type-ui:var(--type-ui-xs)]',
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {icon !== false && (
        <span
          aria-hidden="true"
          className={`inline-grid h-5 shrink-0 place-items-center ${treatment.ink}`}
        >
          {icon ?? toneGlyph(tone)}
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="min-w-0 text-ui leading-5 font-bold [overflow-wrap:anywhere] text-ink-strong">
          {children}
        </span>
        {label != null && (
          <span className={`${TONE_TAG} bg-panel-solid ${treatment.ink}`}>{label}</span>
        )}
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            aria-label={action.ariaLabel}
            className={`ml-auto text-ui-xs leading-5 font-extrabold whitespace-nowrap underline-offset-3 hover:underline ${treatment.ink}`}
          >
            {action.label}
          </button>
        )}
      </div>
      {onDismiss && (
        <DismissButton
          label={dismissLabel}
          onClick={onDismiss}
          className={`-my-1 -mr-1.5 shrink-0 ${treatment.ink}`}
        />
      )}
    </div>
  )
}
