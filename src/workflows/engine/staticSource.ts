// The hard-coded vendor review run, wearing the RunSource interface.
//
// It needs no server and never changes shape. It deliberately does NOT go
// through layout.ts: this run's positions were hand-tuned (see
// docs/workflows/design.md), and re-deriving them would move nodes that were
// placed deliberately.
import {
  APPROVAL_OUTPUTS,
  applyDecision,
  EDGE_SEEDS,
  INITIAL_STATUS,
  RUN_INPUTS,
  STAGE_LANES,
  STAGES,
  STEP_BY_ID,
  STEP_IO,
  STEPS,
} from '../fixtures/vendorRun'
import { initialRunState, runReducer } from './runReducer'
import type { Decision, LogEntry, RunEvent, RunGraph, RunSource } from './types'

/** The extent the authored positions were drawn against. */
const LANE_TOP = -90
const LANE_BOTTOM = 540

const GRAPH: RunGraph = {
  runId: 'run-4821',
  variantId: 'vendor-review',
  title: 'Vendor contract review',
  header: {
    primary: 'Harbor Street Supply Co.',
    secondary: 'Supply agreement · $450,000',
    tertiary: 'Run 4821 · started 9:02 AM',
  },
  actor: { initials: 'DW', name: 'Dana Whitfield', role: 'Buyer' },
  stages: STAGES,
  steps: STEPS,
  stepById: STEP_BY_ID,
  edges: EDGE_SEEDS,
  lanes: STAGE_LANES,
  laneTop: LANE_TOP,
  laneBottom: LANE_BOTTOM,
  focusStepId: 'approve',
  io: STEP_IO,
  inputs: RUN_INPUTS,
  epoch: 0,
}

/** What the gate offers. Declining is a real option even here. */
const DECISIONS: Decision[] = ['approved', 'changes', 'declined']

/** The run's history, as it would have been logged on the way to the gate. */
const SEED_LOG: [number, LogEntry['level'], string, string, string][] = [
  [0, 'info', 'trigger', 'Vendor portal', 'Request received · 6 documents'],
  [4_000, 'info', 'intake', 'Intake agent', 'Classified request, reading documents'],
  [48_000, 'info', 'intake', 'Intake agent', 'Extracted 14 fields from 6 documents'],
  [48_500, 'info', 'registry', 'vendor_registry.pull', 'Supplier rating 742, no flags'],
  [49_000, 'info', 'owners', 'owners.verify', '2 of 2 owners verified'],
  [120_000, 'info', 'financials', 'Review financials', 'Margin cover 1.38× over 3 years'],
  [120_500, 'warn', 'financials', 'Review financials', 'Sales down 18% year over year'],
  [158_000, 'info', 'risk', 'Risk scoring', 'Grade 4 of 10 under model v3.2'],
  [207_000, 'info', 'memo', 'Draft review memo', 'Recommends approve with conditions'],
  [207_500, 'warn', 'policy', 'Policy check', '1 exception: parent company rating 672 under 680'],
  [208_000, 'info', 'policy', 'Policy check', 'Senior buyer not required under $500,000'],
  [208_500, 'human', 'approve', 'Dana W.', 'Waiting on approval · due in 3h 40m'],
]

const START = Date.now()

function seedLog(): LogEntry[] {
  return SEED_LOG.map(([elapsedMs, level, stepId, source, text], i) => ({
    id: `run-4821-${i}`,
    at: START + elapsedMs,
    elapsedMs,
    level,
    stepId,
    source,
    text,
  }))
}

/**
 * A run with no server behind it. Decisions are applied in-process by the same
 * `applyDecision` this demo has always used, and reported back as events so the
 * page cannot tell the difference.
 */
export function createStaticRunSource(): RunSource {
  const listeners = new Set<(event: RunEvent) => void>()
  let statuses = INITIAL_STATUS
  let logSeq = SEED_LOG.length

  /** What the events so far add up to, for a listener who arrives after them. */
  let seen = initialRunState()
  const emit = (event: RunEvent) => {
    seen = runReducer(seen, event)
    listeners.forEach((l) => l(event))
  }

  const log = (level: LogEntry['level'], stepId: string, source: string, text: string) => {
    const elapsedMs = Date.now() - START
    emit({
      type: 'log',
      entries: [
        { id: `run-4821-${logSeq++}`, at: Date.now(), elapsedMs, level, stepId, source, text },
      ],
    })
  }

  const snapshot = (): Extract<RunEvent, { type: 'snapshot' }> => ({
    type: 'snapshot',
    graph: GRAPH,
    statuses,
    phase: statuses.approve === 'waiting' ? 'awaiting' : 'running',
    log: seedLog(),
    awaiting:
      statuses.approve === 'waiting'
        ? [{ stepId: 'approve', decisions: DECISIONS, dueLabel: '3h 40m' }]
        : [],
  })

  seen = runReducer(seen, snapshot())

  return {
    variants: [],

    subscribe(listener) {
      listeners.add(listener)
      // The snapshot already states the open gate, so there is nothing to add.
      // It carries the log and outputs that decisions have added since it began.
      listener({ ...snapshot(), graph: seen.graph!, log: seen.log, phase: seen.phase })
      listener({ type: 'connection', state: 'open' })
      return () => listeners.delete(listener)
    },

    // There is only one run here, so starting is restarting.
    start() {
      this.control('restart')
    },

    decide(stepId, decision, note) {
      if (stepId !== 'approve' || statuses.approve !== 'waiting') return

      const verdict =
        decision === 'approved'
          ? 'Approved'
          : decision === 'changes'
            ? 'Sent back for changes'
            : 'Declined'
      log('human', 'approve', 'Dana W.', note ? `${verdict} — “${note}”` : verdict)

      if (decision === 'declined') {
        // Nothing downstream of a decline runs.
        statuses = { ...statuses, approve: 'failed', letter: 'skipped', notify: 'skipped' }
        emit({ type: 'step', stepId: 'approve', change: { status: 'failed' } })
        emit({ type: 'step', stepId: 'letter', change: { status: 'skipped' } })
        emit({ type: 'step', stepId: 'notify', change: { status: 'skipped' } })
        emit({ type: 'phase', phase: 'finished' })
        log('warn', 'letter', 'Workflow', 'Decision letter and notification skipped')
        return
      }

      const before = statuses
      statuses = applyDecision(statuses, decision)
      for (const id of Object.keys(statuses)) {
        if (statuses[id] !== before[id]) {
          emit({ type: 'step', stepId: id, change: { status: statuses[id] } })
        }
      }

      if (decision === 'changes') {
        log('info', 'memo', 'Draft review memo', 'Revising the memo with your notes')
        emit({ type: 'phase', phase: 'running' })
      } else {
        // The approval's outputs are what the letter is written from.
        emit({
          type: 'step',
          stepId: 'approve',
          change: { io: { ...STEP_IO.approve, outputs: APPROVAL_OUTPUTS } },
        })
        log('info', 'letter', 'Draft decision letter', 'Preparing the approval letter')
        emit({ type: 'phase', phase: 'running' })
      }
    },

    control(action) {
      if (action !== 'restart') return
      statuses = INITIAL_STATUS
      logSeq = SEED_LOG.length
      emit(snapshot())
    },
  }
}

/** One instance for the whole app — stable across renders, as useRun requires. */
export const staticRunSource = createStaticRunSource()
