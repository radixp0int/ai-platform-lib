// A run's record, laid out for the canvas. The Details view reads the run as a
// `RunTrace`; the canvas wants a `RunGraph` with positions and edges. Both come
// from one record here, so the two views of a run can't disagree.
import { feeds, never, type EdgeSeed, type StatusMap } from '../../../workflows/components'
import {
  summarizeStages,
  type RunTrace,
  type TraceStep,
} from '../../../workflows/components/run-trace'
import { placeRun, type LogEntry, type RunGraph } from '../../../workflows/engine'
import type { RunDetail, WireStage, WireStep } from '../../../workflows/engine/wireProtocol'
import type { RunRecord } from '../fixtures/runs'
import { plural } from '../../../lib/plural'
import { DEMO_USER } from '../../../fixtures/platform/user'

/** The kit's stage states: done, the one the run is on, and those still to come. */
export function stageStates(trace: RunTrace): WireStage['status'][] {
  const summaries = summarizeStages(trace)
  const at = summaries.findIndex((s) => s.state === 'waiting' || s.state === 'running')
  return summaries.map((s, i) =>
    i === at
      ? 'current'
      : s.state === 'queued'
        ? 'upcoming'
        : at >= 0 && i > at
          ? 'upcoming'
          : 'done',
  )
}

/** "0:48", "2:05"; past an hour, "3h 12m". */
export function clock(seconds: number): string {
  const whole = Math.floor(seconds)
  const minutes = Math.floor(whole / 60)
  if (whole < 3600) return `${minutes}:${String(whole % 60).padStart(2, '0')}`
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

/** Under a stage's name: who it waits on, else its steps and how long they took. */
export function stageNotes(run: RunRecord): string[] {
  const { trace } = run
  const states = stageStates(trace)
  return summarizeStages(trace).map((stage, i) => {
    const waiting = trace.steps.find((s) => s.stageId === stage.id && s.status === 'waiting')
    if (waiting) {
      const other = waiting.assignee && waiting.assignee !== 'You'
      return `Waiting on ${other ? (run.waitingOn ?? waiting.assignee) : 'you'}`
    }
    const count = plural(stage.stepCount, 'step')
    return states[i] === 'done' && stage.duration !== undefined
      ? `${count} · ${clock(stage.duration)}`
      : count
  })
}

/**
 * Each column joined to the next, like for like, as the blueprint does. Where
 * one step follows another in the same column, only the last of them hands on to
 * the next column and only the first is fed from the one before.
 */
function edgesOf(steps: WireStep[], skipped: Set<string>, follows: [string, string][]): EdgeSeed[] {
  const hasNext = new Set(follows.map(([from]) => from))
  const hasPrevious = new Set(follows.map(([, to]) => to))
  const columns = new Map<number, WireStep[]>()
  for (const step of steps) columns.set(step.column, [...(columns.get(step.column) ?? []), step])
  const order = [...columns.keys()].sort((a, b) => a - b)
  // A branch the run didn't take is drawn as one, from either end of the line.
  const edge = (from: string, to: string): EdgeSeed => ({
    from,
    to,
    state: skipped.has(from) || skipped.has(to) ? never : feeds(to),
  })
  const across = order.slice(0, -1).flatMap((c, k) => {
    const here = columns
      .get(c)!
      .filter((s) => !hasNext.has(s.id))
      .sort((a, b) => a.row - b.row)
    const next = columns
      .get(order[k + 1])!
      .filter((s) => !hasPrevious.has(s.id))
      .sort((a, b) => a.row - b.row)
    return here.flatMap((a, i) =>
      next.flatMap((b, j) => {
        const joined =
          here.length === 1 ||
          next.length === 1 ||
          i === j ||
          (i === here.length - 1 && j > i) ||
          (j === next.length - 1 && i > j)
        return joined ? [edge(a.id, b.id)] : []
      }),
    )
  })
  const known = new Set(steps.map((s) => s.id))
  return [
    ...across,
    ...follows
      .filter(([a, b]) => known.has(a) && known.has(b))
      .map(([a, b]): EdgeSeed => {
        const { state } = edge(a, b)
        // Within a column, nothing has passed along until the first step has run.
        return { from: a, to: b, state: (s) => (s[a] === 'queued' ? 'pending' : state(s)) }
      }),
  ]
}

/** Seconds in a list of earlier steps: "0.8s", "44s", "1:12". */
const took = (seconds: number) =>
  seconds >= 60 ? clock(seconds) : `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)}s`

/** What the canvas's side panel says about a step, past its title. */
function detailOf(run: RunRecord, step: TraceStep): RunDetail {
  const person = step.kind === 'human'
  const rows: [string, string | undefined][] = [
    ['Took', !person && step.duration !== undefined ? took(step.duration) : undefined],
    ['Route', step.route],
    ['Retries', step.retries],
    ['Result', person || step.status === 'queued' ? undefined : step.summary],
  ]
  return {
    summary: step.description,
    due: [step.due, step.timeLeft].filter(Boolean).join(' · ') || undefined,
    rows: rows.flatMap(([label, value]) => (value ? [[label, value] as [string, string]] : [])),
    ...(step.status === 'waiting' ? run.findings?.[step.id] : undefined),
    // How it got here: for the step someone has to answer.
    trace:
      step.status === 'waiting'
        ? run.trace.steps
            .filter((s) => s.startedAt !== undefined && s.startedAt < (step.startedAt ?? 0))
            .map((s): [string, string, string] => [
              clock(s.startedAt!),
              s.title,
              s.duration !== undefined && s.duration >= 0.5 ? took(s.duration) : '',
            ])
        : undefined,
  }
}

/** Every step's named inputs and outputs, with what this run made of them. */
function ioOf(run: RunRecord): Pick<RunGraph, 'io' | 'inputs'> {
  const steps = run.spec?.stages.flatMap((stage) => stage.columns.flat()) ?? []
  const values = run.values ?? {}
  return {
    io: Object.fromEntries(
      steps.flatMap((s) =>
        s.io
          ? [
              [
                s.id,
                {
                  inputs: s.io.inputs,
                  outputs: s.io.outputs.map((o) => ({
                    ...o,
                    value: values[`${s.id}.${o.name}`],
                  })),
                },
              ],
            ]
          : [],
      ),
    ),
    inputs: Object.fromEntries(
      Object.entries(values).flatMap(([key, value]) =>
        key.startsWith('run.') ? [[key.slice(4), value]] : [],
      ),
    ),
  }
}

export function graphOf(run: RunRecord): { graph: RunGraph; statuses: StatusMap } {
  const { trace } = run
  const states = stageStates(trace)
  const notes = stageNotes(run)
  const stages: WireStage[] = trace.stages.map((stage, i) => ({
    id: stage.id,
    name: stage.name,
    sub: notes[i],
    status: states[i],
  }))
  const wire: WireStep[] = trace.steps.map((step) => {
    const [column, row] = run.layout[step.id] ?? [0, 0]
    const waiting = step.status === 'waiting'
    const left = step.timeLeft?.replace(' left', '')
    return {
      id: step.id,
      kind: step.kind,
      stageId: step.stageId,
      title: step.title,
      meta: waiting && left ? `Due in ${left}` : step.summary,
      mono: step.mono,
      statusLabel: waiting ? left : undefined,
      assignee: step.assignee,
      column,
      row,
      detail: detailOf(run, step),
    }
  })
  const placed = placeRun(wire, stages)
  const focus = trace.steps.find((s) => s.status === 'waiting' || s.status === 'failed')
  const graph: RunGraph = {
    runId: trace.id,
    variantId: run.workflowId,
    title: trace.workflow,
    header: { primary: run.subject, secondary: trace.workflow, tertiary: `Run ${trace.id}` },
    actor: { initials: DEMO_USER.initials, name: 'You', role: '' },
    stages: stages.map((s) => ({ id: s.id, name: s.name, sub: s.sub, status: s.status })),
    steps: placed.steps,
    stepById: new Map(placed.steps.map((s) => [s.id, s])),
    edges: edgesOf(
      wire,
      new Set(trace.steps.filter((s) => s.status === 'skipped').map((s) => s.id)),
      run.follows ?? [],
    ),
    lanes: placed.lanes,
    laneTop: placed.laneTop,
    laneBottom: placed.laneBottom,
    focusStepId: focus?.id,
    ...ioOf(run),
    epoch: 0,
  }
  const statuses: StatusMap = Object.fromEntries(trace.steps.map((s) => [s.id, s.status]))
  return { graph, statuses }
}

/** The run log, from each step's history: what the Run log panel lists. */
export function logOf(run: RunRecord): LogEntry[] {
  return run.trace.steps.flatMap((step) =>
    step.startedAt === undefined
      ? []
      : [
          {
            id: `${step.id}-start`,
            at: 0,
            elapsedMs: step.startedAt * 1000,
            level:
              step.status === 'failed' ? 'error' : step.status === 'waiting' ? 'human' : 'info',
            stepId: step.id,
            source: step.title,
            text: step.summary,
          } satisfies LogEntry,
        ],
  )
}
