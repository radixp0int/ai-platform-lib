import { toneGlyph, toneRole, TONE_TAG } from '../../primitives/alert/tone'
import { GlassDots } from '../../primitives/glass-dots'
import { DismissButton } from '../../primitives/icon-button/dismiss-button'
import { BannerAction } from './banner-action'
import { TONES } from './tones'
import type { PlatformBannerProps } from './types'

// The strip is one line tall and wraps when it must. Below 28rem the glyph and
// the × stay with the first line instead of centring on a tall block of text.
const STRIP =
  '@container relative isolate flex min-h-11 shrink-0 items-center gap-x-3 py-1.5 pr-3 pl-4 text-white max-sm:py-2.5 max-sm:pr-2 max-sm:pl-3.5 dark:text-ink-strong dark:shadow-[inset_0_-2px_0_var(--banner-accent)]'
const GLYPH =
  'inline-grid h-6.5 shrink-0 place-items-center @max-[28rem]:self-start dark:text-(color:--banner-accent)'
const BODY = 'flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 @max-[28rem]:gap-y-2'
const TAG = `${TONE_TAG} bg-brand-950/26 dark:bg-transparent dark:text-(color:--banner-accent) dark:ring-1 dark:ring-(color:--banner-accent) dark:ring-inset`
const MESSAGE = 'min-w-0 text-ui leading-5 font-bold [overflow-wrap:anywhere]'
const WHEN = 'font-mono text-xs leading-5 font-semibold tabular-nums dark:text-ink-soft'

/**
 * A notice for the whole platform, across the very top of the page: above the
 * top bar, edge to edge, one line. It says the one thing that is true for
 * everybody signed in right now (a release, a maintenance window, an incident,
 * the all-clear) and offers the one thing to do about it.
 *
 * It is not an `Alert` or a `Notice`, which sit among content and belong to a
 * page. This belongs to the shell: it stays when the page changes, and the host
 * decides when it goes. It holds no copy and no clock: the kind, the message,
 * the time and the action all come from the host, and so does remembering that
 * someone dismissed it.
 *
 * `info` is the platform speaking and wears the glass of the primary button.
 * The other tones are flat on purpose: a state of the service should not look
 * like a promotion. An `error` banner has no dismiss button unless the host
 * passes `onDismiss`, and it is announced to a screen reader as an alert.
 * Put it before the `TopBar` in a column that does not scroll, so it never
 * covers the bar.
 */
export function PlatformBanner({
  tone = 'info',
  label,
  children,
  when,
  action,
  onDismiss,
  dismissLabel = 'Dismiss',
  externalLabel,
  icon,
  glass = true,
  onNavigate,
  role = toneRole(tone),
  className = '',
  ...rest
}: Readonly<PlatformBannerProps>) {
  return (
    <div
      role={role}
      data-tone={tone}
      className={`${STRIP} ${TONES[tone]} ${className}`.trim()}
      {...rest}
    >
      {tone === 'info' && glass && <GlassDots scale="small" className="dark:hidden" />}
      {icon !== false && (
        <span aria-hidden="true" className={GLYPH}>
          {icon ?? toneGlyph(tone, 18)}
        </span>
      )}
      <div className={BODY}>
        {label != null && <span className={TAG}>{label}</span>}
        <span className={MESSAGE}>{children}</span>
        {when != null && <span className={WHEN}>{when}</span>}
        {action && (
          <BannerAction action={action} externalLabel={externalLabel} onNavigate={onNavigate} />
        )}
      </div>
      {onDismiss && (
        <DismissButton
          inverse
          label={dismissLabel}
          onClick={onDismiss}
          className="-mr-0.5 @max-[28rem]:self-start"
        />
      )}
    </div>
  )
}
