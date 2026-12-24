import { useId, useRef } from 'react'
import { IconButton } from '../../../primitives/icon-button'
import { ChevronUpIcon, XIcon } from '../../../primitives/icons'
import type { RunDockPanel, RunDockProps, RunDockSegment } from './types'
// The pill that floats at the foot of a run's canvas: where the run is, and what
// needs a look. Each half opens a sheet above it.
//
// It stands in for a header's title block and stage bar, so the graph keeps the
// whole height. It is not modal: the canvas behind stays usable, and a sheet
// closes on its button, on Escape, or when the host says so.
//
// It is sized by its own @container: on a narrow canvas the words on the
// attention button go and the numbers stay.

/** Past this many stages the segments no longer read as stages. */
const SEGMENTS_UP_TO = 8

// A deep red is the raw ramp step: danger-solid turns light in dark mode, and these sit
// on the white half of the pill or under white figures.
const SEGMENT: Record<RunDockSegment, { off: string; on: string }> = {
  done: { off: 'bg-brand-300', on: 'bg-brand-600' },
  // A lighter orange on the navy, so the current stage reads against the done ones.
  current: { off: 'bg-band-attention', on: 'bg-notify' },
  failed: { off: 'bg-danger-solid', on: 'bg-(--danger-700)' },
  upcoming: { off: 'bg-white/22', on: 'bg-brand-900/18' },
}

const COUNT = { needs: 'bg-notify', danger: 'bg-(--danger-700)', error: 'bg-(--danger-700)' }

const TAB =
  'inline-flex h-9 min-w-0 items-center gap-2 rounded-full px-3.5 text-ui-sm font-extrabold whitespace-nowrap transition-colors'
const OFF = 'text-brand-100 hover:bg-white/10 hover:text-white'
// The picked half turns white, in both modes: the pill itself stays navy.
const ON = 'bg-white text-brand-900'

function Progress({ segments, on }: { segments: RunDockSegment[]; on: boolean }) {
  const look = (segment: RunDockSegment) => SEGMENT[segment][on ? 'on' : 'off']
  if (segments.length > SEGMENTS_UP_TO) {
    const done = segments.filter((segment) => segment === 'done').length
    const at = segments.find((segment) => segment === 'current' || segment === 'failed')
    return (
      <span
        aria-hidden
        className={`flex h-1.5 w-[4.5rem] shrink-0 overflow-hidden rounded-full ${look('upcoming')}`}
      >
        <i className={look('done')} style={{ width: `${(done / segments.length) * 100}%` }} />
        {at && <i className={look(at)} style={{ width: `${100 / segments.length}%` }} />}
      </span>
    )
  }
  return (
    <span aria-hidden className="flex shrink-0 gap-[3px] @max-[400px]:hidden">
      {segments.map((segment, i) => (
        <i key={i} className={`h-1.5 w-3.5 rounded-full ${look(segment)}`} />
      ))}
    </span>
  )
}

const Chevron = ({ up }: { up: boolean }) => (
  <ChevronUpIcon
    width={14}
    height={14}
    className={`shrink-0 transition-transform motion-reduce:transition-none ${up ? 'rotate-180' : ''}`}
  />
)

/** The pill at the foot of a run's canvas: where the run is and what needs a look, each half
 * opening a sheet. */
export function RunDock({
  run,
  attention,
  open,
  onOpenChange,
  label = 'Run progress',
  className = '',
}: RunDockProps) {
  const sheetId = useId()
  const runButton = useRef<HTMLButtonElement>(null)
  const attentionButton = useRef<HTMLButtonElement>(null)
  const counts = attention?.counts.filter((c) => c.count > 0) ?? []
  const sheet =
    open === 'run'
      ? run
      : open === 'attention' && counts.length > 0
        ? { ...attention!, title: attention!.title ?? 'Needs attention' }
        : null

  const close = () => {
    const from = open === 'attention' ? attentionButton : runButton
    onOpenChange(null)
    from.current?.focus()
  }
  const toggle = (panel: RunDockPanel) => onOpenChange(open === panel ? null : panel)

  return (
    // Reversed, so the sheet sits above the pill but follows it in the tab order.
    <div
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !sheet) return
        event.preventDefault()
        event.stopPropagation()
        close()
      }}
      className={`pointer-events-none @container flex flex-col-reverse items-center gap-2.5 ${className}`}
    >
      <div
        role="group"
        aria-label={label}
        className="pointer-events-auto flex max-w-full items-center gap-0.5 rounded-full bg-brand-900 p-[5px] text-white shadow-[0_14px_32px_-14px_var(--shadow-float)] dark:bg-panel-solid dark:ring-1 dark:ring-line"
      >
        <button
          ref={runButton}
          type="button"
          aria-expanded={open === 'run'}
          aria-controls={open === 'run' ? sheetId : undefined}
          onClick={() => toggle('run')}
          className={`${TAB} ${open === 'run' ? ON : OFF}`}
        >
          <Progress segments={run.segments} on={open === 'run'} />
          <span className="truncate">{run.label}</span>
          <Chevron up={open === 'run'} />
        </button>
        {counts.length > 0 && (
          <>
            <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-white/18" />
            <button
              ref={attentionButton}
              type="button"
              aria-expanded={open === 'attention'}
              aria-controls={open === 'attention' ? sheetId : undefined}
              onClick={() => toggle('attention')}
              className={`${TAB} shrink-0 ${open === 'attention' ? ON : OFF}`}
            >
              {counts.map((c) => (
                <span key={c.label} className="flex items-center gap-2 not-first:ml-1.5">
                  <span
                    className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-label text-white ${COUNT[c.tone]}`}
                  >
                    {c.count}
                  </span>
                  <span className="@max-[520px]:sr-only">{c.label}</span>
                </span>
              ))}
              <Chevron up={open === 'attention'} />
            </button>
          </>
        )}
      </div>
      {sheet && (
        <section
          id={sheetId}
          role="dialog"
          aria-label={sheet.title}
          className="pointer-events-auto flex max-h-[min(27.5rem,55vh)] min-h-0 w-[min(40rem,100%)] flex-col rounded-2xl bg-panel-solid shadow-[0_24px_56px_-22px_var(--shadow-float)] ring-1 ring-line transition motion-reduce:transition-none starting:translate-y-3 starting:opacity-0"
        >
          <div className="flex items-center gap-2 pt-3 pr-2.5 pb-1.5 pl-[18px]">
            <h2 className="m-0 min-w-0 flex-1 truncate text-sm font-extrabold text-ink-strong">
              {sheet.title}
            </h2>
            {sheet.aside && (
              <small className="shrink-0 text-xs font-semibold text-ink-soft">{sheet.aside}</small>
            )}
            <IconButton size="sm" shape="rounded" aria-label="Close" onClick={close}>
              <XIcon width={14} height={14} />
            </IconButton>
          </div>
          <div className="min-h-0 overflow-y-auto px-3.5 pt-1 pb-3.5">{sheet.content}</div>
        </section>
      )}
    </div>
  )
}
