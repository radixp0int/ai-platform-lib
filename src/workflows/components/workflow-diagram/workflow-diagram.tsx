import { STEP_KIND_LABEL, type StepKind } from '../types'
import type { WorkflowDiagramProps } from './types'
// How every run of a workflow is built, with every step named and pickable: one
// region per stage, steps stacked by column, lines for what feeds what. With
// `progress`, the live run is drawn over it: finished lines in blue, the step it
// is on ringed in orange.
//
// It is plain DOM and one SVG, so it costs a page nothing: React Flow stays on
// the run page. `WorkflowShape` is the same picture without names, for a card
// that only needs the shape.

const HEAD = 58
const NODE = 34
const GAP = 14
const FOOT = 22
/** A node's left edge and width within its column, out of 100. */
const X = 7
const W = 86

const STRIPE: Record<StepKind, string> = {
  trigger: 'bg-ink-soft',
  agent: 'bg-brand-fg',
  tool: 'bg-success',
  decision: 'bg-warning',
  human: 'bg-notify',
  flow: 'bg-brand-solid',
}

const LEGEND: StepKind[] = ['agent', 'tool', 'decision', 'human']

/** How every run of a workflow is built, each step named and pickable. Uses no React Flow. */
export function WorkflowDiagram({
  stages,
  label,
  selectedId,
  onSelect,
  progress,
  className = '',
}: WorkflowDiagramProps) {
  const columns = stages.flatMap((stage) => stage.columns)
  const total = Math.max(1, columns.length)
  const rows = Math.max(1, ...columns.map((column) => column.length))
  const body = rows * NODE + (rows - 1) * GAP
  const height = HEAD + body + FOOT
  const placed = columns.flatMap((column, c) => {
    const block = column.length * NODE + (column.length - 1) * GAP
    return column.map((step, i) => ({
      step,
      column: c,
      y: HEAD + (body - block) / 2 + i * (NODE + GAP),
    }))
  })
  const done = new Set(progress?.done)
  const reached = (id: string) => done.has(id) || progress?.current === id

  // Each column joins the next: like for like, and the last of the shorter
  // column fans out to whatever is left of the longer one.
  const paths = { done: '', current: '', pending: '' }
  columns.slice(0, -1).forEach((column, c) => {
    const next = columns[c + 1]
    column.forEach((a, i) => {
      next.forEach((b, j) => {
        const joined =
          column.length === 1 ||
          next.length === 1 ||
          i === j ||
          (i === column.length - 1 && j > i) ||
          (j === next.length - 1 && i > j)
        if (!joined) return
        const from = placed.find((p) => p.step.id === a.id)!
        const to = placed.find((p) => p.step.id === b.id)!
        const x1 = c * 100 + X + W
        const x2 = (c + 1) * 100 + X
        const y1 = from.y + NODE / 2
        const y2 = to.y + NODE / 2
        const dx = (x2 - x1) / 2
        const line =
          progress?.current === b.id
            ? 'current'
            : done.has(a.id) && reached(b.id)
              ? 'done'
              : 'pending'
        paths[line] += `M${x1} ${y1}C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`
      })
    })
  })

  const currentStage = stages.find((stage) =>
    stage.columns.some((column) => column.some((step) => step.id === progress?.current)),
  )?.id

  let before = 0
  return (
    <div className={`flex min-w-0 flex-col gap-3 ${className}`}>
      <div className="overflow-x-auto">
        <div
          role="group"
          aria-label={label}
          className="relative min-w-[48rem] overflow-hidden rounded-[12px] bg-tint/4 bg-[radial-gradient(var(--line)_1px,transparent_1.2px)] bg-[length:16px_16px] shadow-[0_0_0_1px_var(--line)]"
          style={{ height }}
        >
          {stages.map((stage, index) => {
            const left = before
            before += stage.columns.length
            return (
              <div
                key={stage.id}
                data-current={stage.id === currentStage || undefined}
                className={`absolute inset-y-0 flex flex-col gap-0.5 border-l border-dashed border-line px-3 pt-2.5 first:border-l-0 ${
                  stage.id === currentStage
                    ? 'bg-notify/5 shadow-[inset_0_2px_0_var(--notify)]'
                    : ''
                }`}
                style={{
                  left: `${(left / total) * 100}%`,
                  width: `${(stage.columns.length / total) * 100}%`,
                }}
              >
                <span className="truncate text-ui-xs font-extrabold text-ink-strong">
                  <i className="mr-1 font-mono text-xs font-semibold text-ink-soft not-italic">
                    {String(index + 1).padStart(2, '0')}
                  </i>
                  {stage.name}
                </span>
                <small className="text-label text-ink-soft">{stage.typicalTime}</small>
              </div>
            )
          })}
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full"
            viewBox={`0 0 ${total * 100} ${height}`}
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d={paths.pending}
              stroke="var(--ink-soft)"
              strokeOpacity={0.55}
              strokeWidth={1.5}
              strokeDasharray="0.1 4"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={paths.done}
              stroke="var(--brand-fg)"
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={paths.current}
              stroke="var(--notify)"
              strokeWidth={1.6}
              strokeDasharray="4 3"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {placed.map(({ step, column, y }) => {
            const selected = step.id === selectedId
            const current = step.id === progress?.current
            // One shadow per state: picked keeps the live run's orange halo.
            const ring = current
              ? selected
                ? 'shadow-[0_0_0_2px_var(--brand-fg),0_0_0_5px_color-mix(in_srgb,var(--notify)_25%,transparent)]'
                : 'shadow-[0_0_0_2px_var(--notify),0_0_0_5px_color-mix(in_srgb,var(--notify)_18%,transparent)]'
              : selected
                ? 'shadow-[0_0_0_2px_var(--brand-fg)]'
                : step.sometimes
                  ? ''
                  : 'shadow-[0_0_0_1px_var(--line)]'
            return (
              <button
                key={step.id}
                type="button"
                aria-pressed={selected}
                aria-label={`${step.title} · ${STEP_KIND_LABEL[step.kind]}${step.sometimes ? ' · runs only sometimes' : ''}${current ? ' · the live run is here' : ''}`}
                title={step.title}
                data-current={current || undefined}
                onClick={() => onSelect(step.id)}
                className={`absolute flex items-center gap-2 overflow-hidden rounded-[8px] pr-2 text-left transition hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  step.sometimes
                    ? 'border border-dashed border-ink-soft/70 bg-panel-solid/60'
                    : 'bg-panel-solid'
                } ${ring}`}
                style={{
                  top: y,
                  height: NODE,
                  left: `${((column * 100 + X) / (total * 100)) * 100}%`,
                  width: `${(W / (total * 100)) * 100}%`,
                }}
              >
                <span aria-hidden className={`w-1 shrink-0 self-stretch ${STRIPE[step.kind]}`} />
                <span
                  className={`min-w-0 truncate text-xs text-ink-strong ${
                    step.kind === 'tool' ? 'font-mono font-semibold' : 'font-bold'
                  }`}
                >
                  {step.title}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-x-4.5 gap-y-1.5 p-0 text-xs text-ink-soft">
        {LEGEND.map((kind) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span aria-hidden className={`h-2.5 w-1 rounded-sm ${STRIPE[kind]}`} />
            {STEP_KIND_LABEL[kind]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-2.5 w-3.5 rounded-sm border border-dashed border-ink-soft"
          />
          Runs only sometimes
        </li>
        {progress && (
          <>
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-4.5 bg-brand-fg" />
              Done in the live run
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="w-4.5 border-t-2 border-dotted border-ink-soft/70" />
              Still to come
            </li>
          </>
        )}
      </ul>
    </div>
  )
}
