import type { RunDockSegment, RunDockStagesProps } from './types'

const BAR: Record<RunDockSegment, string> = {
  done: 'bg-accent',
  current: 'bg-linear-to-r from-notify from-55% to-notify/25 to-55%',
  failed: 'bg-tint/8 ring-[1.5px] ring-danger-solid ring-inset',
  upcoming: 'bg-tint/8',
}

const SAID: Record<RunDockSegment, string> = {
  done: 'Done',
  current: 'Current stage',
  failed: 'Has an error',
  upcoming: 'Not started',
}

/** The run's sheet on a `RunDock`: each stage with where it stands, then a few facts. */
export function RunDockStages({ className = '', stages, facts = [] }: RunDockStagesProps) {
  return (
    <div className={`@container flex flex-col gap-4 px-1 pt-1.5 ${className}`}>
      <ol
        aria-label="Stages"
        className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-x-1.5 gap-y-3 p-0"
      >
        {stages.map((stage) => (
          <li
            key={stage.name}
            aria-current={stage.state === 'current' ? 'step' : undefined}
            className="flex min-w-0 flex-col gap-0.5"
          >
            <span aria-hidden className={`mb-1.5 h-1.5 rounded-full ${BAR[stage.state]}`} />
            <span className="sr-only">{SAID[stage.state]}: </span>
            <b className="truncate text-ui-xs font-extrabold text-ink-strong">{stage.name}</b>
            <small
              title={stage.note}
              className={`truncate text-xs ${
                stage.state === 'failed' ? 'font-bold text-danger-fg' : 'text-ink-soft'
              }`}
            >
              {stage.note}
            </small>
          </li>
        ))}
      </ol>
      {facts.length > 0 && (
        <dl className="m-0 grid grid-cols-3 border-t border-line @max-[420px]:grid-cols-2">
          {facts.map(([label, value]) => (
            <div
              key={label}
              className="flex min-w-0 flex-col gap-0.5 border-b border-line px-1 py-2.5"
            >
              <dt className="text-xs text-ink-soft">{label}</dt>
              <dd title={value} className="m-0 truncate text-ui-sm font-bold text-ink-strong">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
