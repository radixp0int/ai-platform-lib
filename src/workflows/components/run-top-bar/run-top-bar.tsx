import { StatusDot } from '../../../primitives/status-dot'
import { GlassDots, glassBand } from '../../../primitives/glass-dots'
import type { RunTopBarProps, RunTopBarStatus } from './types'
// The bar above the canvas: what this run is, and the controls over it.
//
// Named for the run rather than the app, because demo/components/TopBar.tsx is
// the chat one and these are not interchangeable.
//
// It is sized by a @container, not the viewport: this column is only ~700px wide
// on a 1440 screen, so a viewport breakpoint never fires and the bar overflows
// its panel. As the column narrows it sheds the breadcrumb, then the pill's
// words, then the pill, then the run controls — and only then does the title
// truncate. The details toggle is never dropped: a narrow window is exactly when
// someone wants that 400px back. See docs/workflows/design.md.
//
// `variant="band"` is the same bar as a slim navy row for a run that has the
// whole width, with room in the middle for a view toggle.
import { IconButton } from '../../../primitives/icon-button'
import { ChevronRightIcon, HistoryIcon, MenuIcon, RefreshIcon } from '../../../primitives/icons'
import {
  PanelRightIcon,
  WorkflowPauseIcon,
  WorkflowPlayIcon,
} from '../../../primitives/icons/workflow-icons'
import { Link } from '../../../primitives/link'

const DOT: Record<RunTopBarStatus['tone'], string> = {
  needs: 'bg-notify',
  failed: 'bg-danger-solid',
  running: 'bg-brand-fg',
  done: 'bg-ink-soft',
}

// The band stays navy in both modes, so its colours are literal whites and the
// brand ramp rather than ink tokens that flip with the mode.
const LOOK = {
  bar: {
    root: 'flex h-[72px] items-center gap-3 border-b border-line pr-5',
    soft: 'text-ink-soft',
    title: 'text-base text-ink-strong',
    pill: 'ml-2 h-7 px-3 text-xs text-ink-strong',
    pillTone: {
      needs: 'bg-notify/12',
      failed: 'bg-danger-solid/12',
      running: 'bg-tint/8',
      done: 'bg-tint/8',
    },
    dot: DOT,
    actions: 'ml-auto gap-2',
    button: '',
    pressed: '',
  },
  band: {
    root: `relative grid h-[52px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 border-y border-white/8 pr-3 text-white @max-[1040px]:grid-cols-[minmax(0,1fr)_auto_auto] ${glassBand}`,
    soft: 'text-brand-300',
    title: 'text-sm text-white',
    pill: 'ml-1.5 h-6 px-2.5 text-xs text-white',
    pillTone: {
      needs: 'bg-notify/25',
      failed: 'bg-danger-solid/30',
      running: 'bg-brand-300/20',
      done: 'bg-white/12',
    },
    dot: { ...DOT, running: 'bg-brand-300', done: 'bg-brand-100' },
    actions: 'justify-self-end gap-1 border-l border-white/16 pl-3',
    button: '!size-8 !text-brand-100 hover:!bg-white/10 hover:!text-white',
    pressed: '!bg-white/12 !text-white',
  },
}

/** The bar above a run's canvas: its name, status and controls. */
export function RunTopBar({
  className = '',
  title,
  titleHref,
  parentHref,
  waitingCount,
  status,
  phase,
  onControl,
  restartLabel = 'Restart run',
  viewSwitch,
  variant = 'bar',
  runPanelOpen = true,
  onShowRunPanel,
  detailsOpen,
  onToggleDetails,
  logOpen,
  onToggleLog,
}: RunTopBarProps) {
  const paused = phase === 'paused'
  const over = phase === 'finished' || phase === 'failed'
  const look = LOOK[variant]
  const band = variant === 'band'
  const button = (pressed = false) => `${look.button} ${pressed ? look.pressed : ''}`

  /* First to go when the column gets tight — the page title says it anyway. */
  const crumb = `shrink-0 text-ui-sm ${look.soft} ${band ? '@max-[640px]:hidden' : '@max-[880px]:hidden'}`
  const pill = status?.tone ?? 'needs'

  const trail = (
    <>
      {parentHref ? (
        <Link href={parentHref} variant="plain" className={`${crumb} hover:underline`}>
          Workflows
        </Link>
      ) : (
        <span className={crumb}>Workflows</span>
      )}
      <ChevronRightIcon width={14} height={14} className={crumb} />
      <h1 className={`m-0 min-w-0 truncate font-bold tracking-tight ${look.title}`}>
        {titleHref ? (
          <Link href={titleHref} variant="plain" className="text-inherit hover:underline">
            {title}
          </Link>
        ) : (
          title
        )}
      </h1>
      {/* Sheds words, then disappears — the sidebar's "Needs you" count carries
          the same fact, so this is the first thing that can go. */}
      {(status || waitingCount > 0) && (
        <span
          className={`inline-flex shrink-0 items-center gap-2 rounded-control font-bold whitespace-nowrap ${look.pill} ${look.pillTone[pill]} @max-[620px]:hidden`}
        >
          <StatusDot className={`size-2 rounded-full ${look.dot[pill]}`} aria-hidden />
          {status ? (
            status.label
          ) : (
            <>
              <span className="@max-[760px]:hidden">
                Waiting on {waitingCount} approval{waitingCount === 1 ? '' : 's'}
              </span>
              <span className="@min-[760px]:hidden">
                {waitingCount} approval{waitingCount === 1 ? '' : 's'}
              </span>
            </>
          )}
        </span>
      )}
    </>
  )

  return (
    <div
      className={`shrink-0 overflow-hidden ${look.root} ${
        runPanelOpen ? (band ? 'pl-3.5' : 'pl-6') : 'pl-3'
      } ${className}`}
    >
      {band && <GlassDots scale="small" reveal="corner" />}
      {/* With the run panel collapsed this is the app's top-left corner, which is
          where people reach for the menu. */}
      {!runPanelOpen && !band && (
        <IconButton
          shape="rounded"
          onClick={onShowRunPanel}
          className="shrink-0"
          aria-label="Show run panel"
          title="Show run panel"
        >
          <MenuIcon width={18} height={18} />
        </IconButton>
      )}
      {band ? <div className="flex min-w-0 items-center gap-2.5">{trail}</div> : trail}
      {band ? <div className="justify-self-center">{viewSwitch}</div> : viewSwitch}

      <div className={`flex shrink-0 items-center ${look.actions}`}>
        {/* Icon-only: beside a title and a status pill, labelled buttons don't
            fit the column at any useful width. There is no theme switch here —
            that belongs to the app's top bar, not to one page of it. */}
        <IconButton
          shape="rounded"
          onClick={onToggleLog}
          active={logOpen}
          aria-pressed={logOpen}
          aria-expanded={logOpen}
          aria-controls="wf-run-log"
          aria-label="Run log"
          title="Run log"
          className={`@max-[560px]:hidden ${button(logOpen)}`}
        >
          <HistoryIcon width={16} height={16} />
        </IconButton>
        <IconButton
          shape="rounded"
          onClick={() => onControl(paused ? 'resume' : 'pause')}
          disabled={over}
          active={paused}
          aria-pressed={paused}
          aria-label={paused ? 'Resume run' : 'Pause run'}
          title={paused ? 'Resume run' : 'Pause run'}
          className={`@max-[560px]:hidden ${button(paused)}`}
        >
          {paused ? (
            <WorkflowPlayIcon width={16} height={16} />
          ) : (
            <WorkflowPauseIcon width={16} height={16} />
          )}
        </IconButton>
        <IconButton
          shape="rounded"
          onClick={() => onControl('restart')}
          aria-label={restartLabel}
          title={restartLabel}
          className={`@max-[560px]:hidden ${button()}`}
        >
          <RefreshIcon width={16} height={16} />
        </IconButton>
        {/* Deliberately never hidden: a narrow window is exactly when someone
            wants the 400px details panel back. */}
        <IconButton
          shape="rounded"
          onClick={onToggleDetails}
          active={detailsOpen}
          aria-pressed={detailsOpen}
          aria-label={detailsOpen ? 'Hide step details' : 'Show step details'}
          title={detailsOpen ? 'Hide step details' : 'Show step details'}
          className={button(detailsOpen)}
        >
          <PanelRightIcon width={16} height={16} />
        </IconButton>
      </div>
    </div>
  )
}
