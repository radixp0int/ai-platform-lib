// One run of a workflow, as a page with two views: Canvas, the React Flow map
// of the run, and Details, the full run details.
//
// Canvas (board "Workflow run 2.0 · Canvas") gives the graph the height: one
// slim navy row with the trail, status, view toggle and run controls
// (RunTopBar), and a floating dock for the stages and what needs a look
// (RunDock). A picked step opens in a side panel (StepInspector).
//
// Details (boards RunA1 to RunA3) has the taller band: trail, toggle, title and
// status, a line of facts and the stage bar with its counters. It lists every
// step grouped by stage (RunStepGroups) beside the selected step
// (TraceInspector): an approval bar or a failed step's bar on top, its facts,
// then Summary, Trace, Input and output and Raw span.
//
// A run that needs you opens on Details with that step selected; a failed step
// opens on Trace; a running run with nothing pending opens on Canvas; a
// finished run opens on Details with Run again.
import { ReactFlowProvider } from '@xyflow/react'
import { useMemo, useState } from 'react'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { Alert } from '../../../primitives/alert'
import { Breadcrumbs } from '../../../primitives/breadcrumbs'
import { GlassDots, glassBand } from '../../../primitives/glass-dots'
import { Button } from '../../../primitives/button'
import { EmptyState } from '../../../primitives/empty-state'
import {
  ChevronLeftIcon,
  CopyIcon,
  DotsIcon,
  ListIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  RefreshIcon,
  WorkflowIcon,
  XIcon,
} from '../../../primitives/icons'
import { Menu, MenuItem, MenuSeparator } from '../../../primitives/menu'
import { Popover } from '../../../primitives/popover'
import { SegmentedControl } from '../../../primitives/segmented-control'
import { Skeleton } from '../../../primitives/skeleton'
import { DecisionForm } from '../../../workflows/components/decision-form'
import { RunLog } from '../../../workflows/components/run-log'
import { RunStepGroups, type StepFilter } from '../../../workflows/components/run-step-groups'
import type { RunTrace, TraceStep } from '../../../workflows/components/run-trace'
import {
  TraceInspector,
  type TraceInspectorTab,
} from '../../../workflows/components/trace-inspector'
import { EDGE_TOKENS, WorkflowCanvas } from '../../../workflows/components/workflow-canvas'
import { resolveStepIO, type Decision } from '../../../workflows/engine'
import { toast, Toaster } from '../../../primitives/toast'
import { VENDOR_RUN, type RunRecord } from '../fixtures/runs'
import { DEFAULT_LINKS, type WorkflowLinks } from '../links'
import type { RecipeState } from '../types'
import { graphOf, logOf, stageNotes, stageStates } from './run-graph'
import { CancelRunDialog } from '../../../workflows/components/cancel-run-dialog'
import { RunBand, RunBandButton } from '../../../workflows/components/run-band'
import {
  RunDock,
  RunDockAttention,
  RunDockStages,
  type RunDockPanel,
  type RunDockSegment,
} from '../../../workflows/components/run-dock'
import { RunTopBar } from '../../../workflows/components/run-top-bar'
import { StepInspector } from '../../../workflows/components/step-inspector'
import { plural } from '../../../lib/plural'
import { LoadError } from '../../../components/load-error'
import { DEMO_USER } from '../../../fixtures/platform/user'

export type RunView = 'canvas' | 'details'

export type WorkflowRunPageProps = {
  /** The run to show. Defaults to the vendor contract review waiting on you. */
  run?: RunRecord
  /** `loading` draws the page's frame while the run arrives; `unavailable` says it can't. */
  state?: RecipeState
  /** The view to open on. Left out, it follows the run: see the note at the top. */
  view?: RunView
  /** The step to select in Details. */
  step?: string
  /** A stage whose group Details unfolds. */
  stage?: string
  /** Opens the run log on the canvas. */
  log?: boolean
  links?: WorkflowLinks
  onRetry?: () => void
}

/** Past this many stages the band's bar drops the names and says where the run is. */
const NAMED_STAGES = 6

/** "Dana Whitfield" → "DW". The viewer is the demo user, whom a run calls "You". */
const initialsOf = (name: string) =>
  name === 'You'
    ? DEMO_USER.initials
    : name
        .split(' ')
        .map((part) => part.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase()

/** "Due today 2:00 PM · 3h 40m left". */
const dueLine = (step: TraceStep) =>
  step.due
    ? [`Due ${step.due.charAt(0).toLowerCase()}${step.due.slice(1)}`, step.timeLeft]
        .filter(Boolean)
        .join(' · ')
    : undefined

const waitingStep = (trace: RunTrace) => trace.steps.find((s) => s.status === 'waiting')
/** A declined approval lands on `failed` too, but it is an answer: nothing to retry. */
const isDeclined = (step: TraceStep) => step.kind === 'human' && step.status === 'failed'
const failedSteps = (trace: RunTrace) =>
  trace.steps.filter((s) => s.status === 'failed' && !isDeclined(s))

function openingView(trace: RunTrace): RunView {
  if (trace.state === 'running' && failedSteps(trace).length === 0) return 'canvas'
  return 'details'
}

function openingStep(trace: RunTrace): string | undefined {
  const begun = trace.steps.filter((s) => s.startedAt !== undefined)
  return (waitingStep(trace) ?? failedSteps(trace)[0] ?? begun[begun.length - 1])?.id
}

/** The band's status pill: what the run as a whole is doing. */
function runStatus(run: RunRecord): {
  label: string
  tone: 'needs' | 'failed' | 'running' | 'done'
} {
  const { trace } = run
  if (trace.state === 'waiting')
    return { label: run.waitingOn ? `Waiting on ${run.waitingOn}` : 'Needs you', tone: 'needs' }
  if (trace.state === 'failed')
    return { label: `Failed at ${failedSteps(trace)[0]?.title ?? 'a step'}`, tone: 'failed' }
  if (trace.state === 'running') return { label: 'Running', tone: 'running' }
  const outcome = run.outcome ?? (trace.steps.some(isDeclined) ? 'Declined' : 'Done')
  return { label: outcome, tone: 'done' }
}

export function WorkflowRunPage({
  run: given = VENDOR_RUN,
  state = 'ready',
  view: initialView,
  step: initialStep,
  stage,
  log: initialLog = false,
  links = DEFAULT_LINKS,
  onRetry,
}: WorkflowRunPageProps) {
  // The run as this page has changed it: a decision moves its steps on.
  const [trace, setTrace] = useState(given.trace)
  const run = useMemo(() => ({ ...given, trace }), [given, trace])
  const [view, setView] = useState<RunView>(initialView ?? openingView(given.trace))
  const [selectedId, setSelectedId] = useState<string | undefined>(
    initialStep ?? openingStep(given.trace),
  )
  const [filter, setFilter] = useState<StepFilter>('all')
  const [paused, setPaused] = useState(false)
  const [logOpen, setLogOpen] = useState(initialLog)
  // Canvas: the side panel, the dock's open sheet, folded stages, and a stage
  // picked by its header.
  const [inspect, setInspect] = useState(false)
  const [dock, setDock] = useState<RunDockPanel | null>(null)
  const [folded, setFolded] = useState<string[]>([])
  const [foldFocus, setFoldFocus] = useState({ stageId: null as string | null, seq: 0 })
  const [stageFocus, setStageFocus] = useState({ id: null as string | null, seq: 0 })
  // On a narrow screen the list and the step panel take turns. A link that names a
  // step, or a run that needs someone, opens on the panel.
  const [pushed, setPushed] = useState(
    () =>
      Boolean(initialStep) ||
      Boolean(waitingStep(given.trace)) ||
      failedSteps(given.trace).length > 0,
  )
  const [canceling, setCanceling] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<HTMLButtonElement | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const narrow = useMediaQuery('(max-width: 900px)')
  const say = (message: string) => {
    toast(message, { id: 'page-feedback' })
  }

  const { graph, statuses } = useMemo(() => graphOf(run), [run])
  const logEntries = useMemo(() => logOf(run), [run])
  const stepTitles = useMemo(
    () => new Map(trace.steps.map((s) => [s.id, s.title] as [string, string])),
    [trace],
  )

  if (state !== 'ready') {
    return (
      <div className="flex h-full min-h-0 flex-col bg-canvas">
        <header
          className={`relative px-7 py-4 text-white max-md:px-4 dark:border-b dark:border-line ${glassBand}`}
        >
          <GlassDots reveal="corner" />
          <Breadcrumbs
            tone="inverse"
            items={[{ label: 'Workflows', href: links.list }, { label: 'Run' }]}
          />
          {state === 'loading' ? (
            <div role="status" aria-label="Loading the run" className="mt-3 flex flex-col gap-2.5">
              <Skeleton className="h-6 w-80 max-w-full !bg-white/15" />
              <Skeleton className="h-3.5 w-[28rem] max-w-full !bg-white/10" />
              <Skeleton className="h-1.5 w-[30rem] max-w-full !bg-white/10" />
            </div>
          ) : (
            <h1 className="mt-2 text-display-xs font-light">Run unavailable</h1>
          )}
        </header>
        {state === 'loading' ? (
          <div className="grid min-h-0 flex-1 grid-cols-[360px_minmax(0,1fr)] max-lg:grid-cols-1">
            <div className="flex flex-col gap-3 border-r border-line bg-panel-solid p-4">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
            <div className="flex flex-col gap-3 p-8 max-lg:hidden">
              <Skeleton className="h-7 w-72" />
              <Skeleton className="h-4 w-[32rem]" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        ) : (
          <div className="grid flex-1 place-items-center p-6">
            <LoadError
              title="This run couldn’t be loaded"
              onRetry={onRetry}
              back={{ label: 'Back to Workflows', href: links.list }}
              className="max-w-md rounded-surface border border-line bg-panel-solid px-8 py-10"
            >
              The workflow service didn’t answer. The run itself carries on; try again in a moment.
            </LoadError>
          </div>
        )}
      </div>
    )
  }

  const status = runStatus(run)
  const waiting = waitingStep(trace)
  const failed = failedSteps(trace)
  const stageStatus = stageStates(trace)
  const at = stageStatus.indexOf('current')
  const current = at >= 0 ? trace.stages[at] : undefined
  const stageLine = current
    ? `Stage ${at + 1} of ${trace.stages.length} · ${current.name}`
    : trace.state === 'done'
      ? `All ${trace.stages.length} stages done`
      : `${trace.stages.length} stages`
  const selected = trace.steps.find((s) => s.id === selectedId)
  const selectedStage = trace.stages.find((s) => s.id === selected?.stageId)
  const row = { id: run.workflowId, runId: trace.id }
  const ended = trace.state === 'done'
  const waitingLabel = (step: TraceStep) =>
    step.assignee && step.assignee !== 'You'
      ? `Waiting on ${run.waitingOn ?? step.assignee}`
      : 'Needs you'

  const select = (id: string) => {
    setSelectedId(id)
    setPushed(true)
  }
  const show = (next: StepFilter) => {
    setFilter(next)
    setView('details')
    setPushed(false)
  }

  const decide = (decision: Decision, note?: string) => {
    if (!waiting) return
    setTrace((t) => ({
      ...t,
      state: decision === 'approved' ? 'running' : decision === 'declined' ? 'done' : 'running',
      steps: t.steps.map((s) =>
        // A decline stops the run: what was still to come never runs.
        decision === 'declined' && s.status === 'queued'
          ? { ...s, status: 'skipped', summary: 'Not run' }
          : s.id === waiting.id
            ? {
                ...s,
                status:
                  decision === 'approved'
                    ? 'approved'
                    : decision === 'changes'
                      ? 'changes'
                      : 'failed',
                summary:
                  decision === 'approved'
                    ? 'Approved by you'
                    : decision === 'changes'
                      ? 'Sent back for changes'
                      : 'Declined',
                history: [
                  ...(s.history ?? []),
                  {
                    at: 'Now',
                    text: note
                      ? `${decision === 'approved' ? 'Approved' : decision === 'changes' ? 'Sent back' : 'Declined'}: “${note}”`
                      : decision === 'approved'
                        ? 'Approved'
                        : decision === 'changes'
                          ? 'Sent back'
                          : 'Declined',
                  },
                ],
              }
            : s,
      ),
    }))
    say(
      decision === 'approved'
        ? `Approved. ${trace.workflow} carries on`
        : decision === 'changes'
          ? 'Sent back for changes'
          : 'Declined. The run stops here',
    )
  }

  const stepBar = (step: TraceStep) => {
    if (step.status === 'waiting') {
      return step.assignee && step.assignee !== 'You' ? (
        <Alert
          variant="bar"
          tone="warning"
          layout="inline"
          title={waitingLabel(step)}
          action={{
            label: `Remind ${run.waitingOn ?? step.assignee}`,
            onClick: () => say(`Reminder sent to ${step.assignee}`),
          }}
        >
          {dueLine(step)}
        </Alert>
      ) : (
        <Alert variant="bar" tone="warning" title="Your approval is needed" icon={false}>
          <span className="mb-2.5 block">{dueLine(step)}</span>
          <DecisionForm
            key={step.id}
            id={`decide-${step.id}`}
            decisions={['approved', 'changes', 'declined']}
            noteRequiredFor={['changes']}
            busy={false}
            onDecide={decide}
          />
        </Alert>
      )
    }
    if (step.status === 'failed' && !isDeclined(step)) {
      return (
        <Alert variant="bar" tone="error" title={`${step.title} failed`}>
          <span className="block">{step.failure}</span>
          <span className="mt-2.5 flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              icon={<RefreshIcon width={13} height={13} />}
              onClick={() => say(`Retrying ${step.title}`)}
            >
              Retry step
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setView('canvas')
                setLogOpen(true)
              }}
            >
              Open run log
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => say('Choosing someone to assign would open here')}
            >
              Assign to someone
            </Button>
            {step.retries && (
              <small className="ml-auto text-xs text-ink-soft">{step.retries} retries used</small>
            )}
          </span>
        </Alert>
      )
    }
    return undefined
  }

  const stepsInStage = selected ? trace.steps.filter((s) => s.stageId === selected.stageId) : []
  const panel = selected ? (
    <TraceInspector
      key={selected.id}
      step={selected}
      stageName={selectedStage?.name ?? ''}
      runId={trace.id}
      defaultTab={selected.status === 'failed' ? 'trace' : ('summary' as TraceInspectorTab)}
      statusLabel={
        selected.status === 'waiting'
          ? waitingLabel(selected)
          : isDeclined(selected)
            ? 'Declined'
            : selected.status === 'changes'
              ? 'Sent back'
              : undefined
      }
      context={`${selectedStage?.name} · step ${stepsInStage.indexOf(selected) + 1} of ${stepsInStage.length}`}
      actions={stepBar(selected)}
      className="!border-0 !bg-transparent !shadow-none"
    />
  ) : (
    <EmptyState className="grid h-full place-items-center p-8 text-center text-ui-small text-ink-soft">
      Pick a step to see what it did.
    </EmptyState>
  )

  const list = (
    <RunStepGroups
      trace={trace}
      selectedId={selectedId}
      onSelect={select}
      waitingLabel={waitingLabel}
      filter={filter}
      onFilterChange={setFilter}
      openStageId={stage}
      className="h-full"
    />
  )

  const togglePause = () => {
    setPaused(!paused)
    say(`Run ${trace.id} ${paused ? 'resumed' : 'paused'}`)
  }

  const mainAction =
    trace.state === 'done' ? (
      <RunBandButton onClick={() => say(`The start form for ${trace.workflow} would open here`)}>
        <PlayIcon width={13} height={13} />
        Run again
      </RunBandButton>
    ) : trace.state === 'failed' && failed[0] ? (
      <RunBandButton onClick={() => say(`Retrying ${failed[0].title}`)}>
        <RefreshIcon width={13} height={13} />
        Retry step
      </RunBandButton>
    ) : (
      <RunBandButton aria-pressed={paused} onClick={togglePause}>
        {paused ? <PlayIcon width={13} height={13} /> : <PauseIcon width={13} height={13} />}
        {paused ? 'Resume run' : 'Pause run'}
      </RunBandButton>
    )

  const choose = (fn: () => void) => () => {
    setMenuOpen(false)
    fn()
  }

  const waitingSteps = trace.steps.filter((s) => s.status === 'waiting')
  const stageName = (step: TraceStep) => trace.stages.find((s) => s.id === step.stageId)?.name ?? ''
  const toLook = waitingSteps.length + failed.length
  const viewOptions = [
    {
      value: 'canvas',
      label: (
        <span className="inline-flex items-center gap-1.5">
          <WorkflowIcon width={13} height={13} />
          Canvas
        </span>
      ),
    },
    {
      value: 'details',
      label: (
        <span className="inline-flex items-center gap-1.5">
          <ListIcon width={13} height={13} />
          Details
          {/* Over the canvas the toggle says how much waits in the other view. */}
          {view === 'canvas' && toLook > 0 && (
            <span className="grid h-4 min-w-4 place-items-center rounded-full bg-notify px-1 text-2xs text-white">
              <span aria-hidden>{toLook}</span>
              <span className="sr-only">, {toLook} to look at</span>
            </span>
          )}
        </span>
      ),
    },
  ]

  const canvasBar = () => (
    <div className="@container shrink-0">
      <RunTopBar
        variant="band"
        title={trace.workflow}
        titleHref={links.workflow(row)}
        parentHref={links.list}
        waitingCount={waitingSteps.length}
        status={
          paused
            ? { label: 'Paused', tone: 'done' }
            : trace.state === 'waiting' && waitingSteps.length > 0
              ? undefined
              : status
        }
        phase={
          paused
            ? 'paused'
            : trace.state === 'done'
              ? 'finished'
              : trace.state === 'failed'
                ? 'failed'
                : trace.state === 'waiting'
                  ? 'awaiting'
                  : 'running'
        }
        onControl={(action) => {
          if (action !== 'restart') return togglePause()
          say(
            ended
              ? `The start form for ${trace.workflow} would open here`
              : `Run ${trace.id} restarted`,
          )
        }}
        restartLabel={ended ? 'Run again' : undefined}
        viewSwitch={
          <SegmentedControl
            label="View"
            tone="inverse"
            value={view}
            onValueChange={(next) => setView(next as RunView)}
            options={viewOptions}
            className="[&_button]:!h-[26px] [&_button]:!px-2.5 [&_button]:!text-ui-compact"
          />
        }
        detailsOpen={inspect}
        onToggleDetails={() => setInspect(!inspect)}
        logOpen={logOpen}
        onToggleLog={() => setLogOpen(!logOpen)}
      />
    </div>
  )

  /** The graph, the dock over its foot, the picked step beside it and the log under it. */
  const canvas = () => {
    const notes = stageNotes(run)
    const broken = failed.map((s) => s.stageId)
    const failedAt =
      trace.state === 'failed' ? trace.stages.findIndex((s) => s.id === broken[0]) : -1
    const here = current ? at : failedAt
    const segments: RunDockSegment[] = stageStatus.map((s, i) =>
      i === failedAt ? 'failed' : s === 'current' ? 'current' : s === 'done' ? 'done' : 'upcoming',
    )
    const next = trace.steps.find((s) => s.status === 'queued')
    const about = run.overview ?? [
      ['Subject', run.subject],
      ['Started by', trace.startedBy],
    ]
    const facts: [string, string][] = [
      ...about.slice(0, 2),
      ['Run', `${trace.id} · started ${trace.startedLabel}`],
      ...about.slice(2),
      ...(next ? [[waiting ? 'Next if approved' : 'Next', next.title] as [string, string]] : []),
    ]
    const review = (id: string) => {
      setSelectedId(id)
      setStageFocus((s) => ({ ...s, id: null }))
      setInspect(true)
      setDock(null)
    }
    const picked = selected ? graph.stepById.get(selected.id) : undefined
    const mine = selected?.status === 'waiting' && (selected.assignee ?? 'You') === 'You'

    return (
      <div
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !event.defaultPrevented) setInspect(false)
        }}
        // On a phone the legend gives its corner to the dock, which stops short of
        // the zoom controls.
        className={`relative flex min-h-0 flex-1 flex-col bg-panel-solid dark:bg-canvas max-sm:[&_.react-flow__panel.bottom.left]:hidden ${EDGE_TOKENS}`}
      >
        <div className="relative min-h-0 flex-1">
          <ReactFlowProvider>
            <WorkflowCanvas
              graph={graph}
              statuses={statuses}
              selectedId={selectedId ?? null}
              onSelect={(id) => {
                setDock(null)
                if (!id) return setInspect(false)
                setSelectedId(id)
                setStageFocus((s) => ({ ...s, id: null }))
                setInspect(true)
              }}
              selectedStageId={stageFocus.id ?? selected?.stageId ?? null}
              onSelectStage={(id) => setStageFocus((s) => ({ id, seq: s.seq + 1 }))}
              stageFocusSeq={stageFocus.seq}
              foldedStageIds={folded}
              onToggleFold={(id) => {
                setFolded((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
                setFoldFocus((f) => ({ stageId: id, seq: f.seq + 1 }))
              }}
              foldFocus={foldFocus}
            />
          </ReactFlowProvider>
          <RunDock
            className="absolute inset-x-3 bottom-4 z-10 max-sm:right-[4.5rem]"
            open={dock}
            onOpenChange={setDock}
            run={{
              label:
                here >= 0
                  ? `${trace.stages[here].name} · stage ${here + 1} of ${trace.stages.length}`
                  : stageLine,
              segments,
              title: `Run ${trace.id} · ${trace.workflow}`,
              aside: here >= 0 ? `Stage ${here + 1} of ${trace.stages.length}` : undefined,
              content: (
                <RunDockStages
                  stages={trace.stages.map((s, i) => {
                    const errors = broken.filter((id) => id === s.id).length
                    const on = segments[i] === 'current'
                    return {
                      name: s.name,
                      note:
                        errors > 0 && !on
                          ? `${plural(
                              trace.steps.filter((step) => step.stageId === s.id).length,
                              'step',
                            )} · ${plural(errors, 'error')}`
                          : notes[i],
                      state: errors > 0 && !on ? 'failed' : segments[i],
                    }
                  })}
                  facts={facts}
                />
              ),
            }}
            attention={{
              counts: [
                { count: waitingSteps.length, label: 'Needs approval', tone: 'needs' },
                {
                  count: failed.length,
                  label: failed.length === 1 ? 'Error' : 'Errors',
                  tone: 'error',
                },
              ],
              aside: [
                waitingSteps.length > 0 && plural(waitingSteps.length, 'approval'),
                failed.length > 0 && plural(failed.length, 'error'),
              ]
                .filter(Boolean)
                .join(' · '),
              content: (
                <RunDockAttention
                  groups={[
                    {
                      title: 'Needs approval',
                      tone: 'needs',
                      items: waitingSteps.map((s) => ({
                        id: s.id,
                        title: s.title,
                        meta: [
                          `${stageName(s)} stage`,
                          s.assignee === 'You' ? 'you' : s.assignee,
                          s.timeLeft && `due in ${s.timeLeft.replace(' left', '')}`,
                        ]
                          .filter(Boolean)
                          .join(' · '),
                        note: (
                          s.notes?.find((n) => n.heading === 'Policy exception') ?? s.notes?.[0]
                        )?.body,
                        actions: [
                          { label: 'Review', primary: true, onClick: () => review(s.id) },
                          ...(s.assignee && s.assignee !== 'You'
                            ? [
                                {
                                  label: `Remind ${run.waitingOn ?? s.assignee}`,
                                  onClick: () => say(`Reminder sent to ${s.assignee}`),
                                },
                              ]
                            : []),
                        ],
                      })),
                    },
                    {
                      title: 'Errors',
                      tone: 'error',
                      items: failed.map((s) => ({
                        id: s.id,
                        title: `${s.title} failed`,
                        meta: `${stageName(s)} · ${s.summary}`,
                        note: s.failure,
                        actions: [
                          { label: 'Retry step', onClick: () => say(`Retrying ${s.title}`) },
                          {
                            label: 'Open the log',
                            onClick: () => {
                              setLogOpen(true)
                              setDock(null)
                            },
                          },
                        ],
                      })),
                    },
                  ]}
                />
              ),
            }}
          />
          {inspect && (
            <div className="absolute inset-y-0 right-0 z-20 flex w-[min(25rem,100%)] bg-panel-solid shadow-[-18px_0_40px_-28px_var(--shadow-float)]">
              <StepInspector
                step={
                  picked
                    ? {
                        ...picked,
                        initials: picked.assignee ? initialsOf(picked.assignee) : undefined,
                      }
                    : null
                }
                status={selected?.status}
                io={selected ? resolveStepIO(graph, statuses, selected.id) : null}
                decisions={mine ? ['approved', 'changes', 'declined'] : []}
                noteRequiredFor={['changes']}
                busy={false}
                onClose={() => setInspect(false)}
                onExpand={() => {
                  setInspect(false)
                  setView('details')
                  setPushed(true)
                }}
                onDecide={decide}
              />
            </div>
          )}
        </div>
        <RunLog
          entries={logEntries}
          trimmed={0}
          open={logOpen}
          stepTitles={stepTitles}
          onSelectStep={(id) => {
            setSelectedId(id)
            setInspect(true)
          }}
          onClose={() => setLogOpen(false)}
        />
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      {view === 'canvas' ? (
        canvasBar()
      ) : (
        <RunBand
          crumbs={[
            { label: 'Workflows', href: links.list },
            { label: trace.workflow, href: links.workflow(row) },
          ]}
          view={view}
          views={viewOptions}
          onViewChange={(next) => setView(next as RunView)}
          actions={
            <>
              {mainAction}
              <RunBandButton
                iconOnly
                ref={setMenuAnchor}
                aria-label="More actions"
                title="More actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
              >
                <DotsIcon width={15} height={15} />
              </RunBandButton>
              <Popover
                anchor={menuAnchor}
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
                label={`Actions for run ${trace.id}`}
                width={232}
                align="end"
              >
                <Menu aria-label={`Actions for run ${trace.id}`}>
                  <MenuItem
                    icon={<WorkflowIcon width={15} height={15} />}
                    label="View workflow"
                    onSelect={choose(() => links.go(links.workflow(row)))}
                  />
                  <MenuItem
                    icon={<PencilIcon width={15} height={15} />}
                    label="Edit workflow"
                    onSelect={choose(() => say(`The editor for ${trace.workflow} would open here`))}
                  />
                  <MenuItem
                    icon={<PlayIcon width={15} height={15} />}
                    label="Start a run"
                    onSelect={choose(() =>
                      say(`The start form for ${trace.workflow} would open here`),
                    )}
                  />
                  <MenuItem
                    icon={<RefreshIcon width={15} height={15} />}
                    label="Restart run"
                    hint={ended ? 'The run has ended' : undefined}
                    disabled={ended}
                    onSelect={choose(() => say(`Run ${trace.id} restarted`))}
                  />
                  <MenuItem
                    icon={<CopyIcon width={15} height={15} />}
                    label="Copy run link"
                    onSelect={choose(() => {
                      const url = new URL(links.run(row), window.location.href).toString()
                      void navigator.clipboard?.writeText(url).catch(() => undefined)
                      say(`Copied the link to run ${trace.id}`)
                    })}
                  />
                  <MenuSeparator />
                  <MenuItem
                    icon={<XIcon width={15} height={15} />}
                    label="Cancel run…"
                    tone="danger"
                    hint={ended ? 'The run has ended' : undefined}
                    disabled={ended}
                    onSelect={choose(() => setCanceling(true))}
                  />
                </Menu>
              </Popover>
            </>
          }
          title={`Run ${trace.id} · ${run.subject}`}
          status={{ label: paused ? 'Paused' : status.label, tone: status.tone }}
          facts={run.facts}
          progress={
            trace.stages.length > 0
              ? {
                  label: stageLine,
                  names:
                    trace.stages.length <= NAMED_STAGES
                      ? trace.stages.map((s) => s.name)
                      : undefined,
                  segments: stageStatus.map((s) =>
                    s === 'current' ? 'current' : s === 'done' ? 'done' : 'upcoming',
                  ),
                  failed: trace.stages.flatMap((s, i) =>
                    failed.some((f) => f.stageId === s.id) ? [i] : [],
                  ),
                  current:
                    trace.state === 'waiting'
                      ? 'waiting'
                      : trace.state === 'failed'
                        ? 'failed'
                        : 'running',
                  caption: trace.stages.length > NAMED_STAGES || !current ? stageLine : undefined,
                }
              : undefined
          }
          counters={[
            ...(waiting
              ? [
                  {
                    label: waitingLabel(waiting) === 'Needs you' ? '1 needs you' : '1 waiting',
                    tone: 'needs' as const,
                    onClick: () => show('needs'),
                  },
                ]
              : []),
            ...(failed.length > 0 && trace.state !== 'failed'
              ? [
                  {
                    label: `${failed.length} failed step${failed.length === 1 ? '' : 's'}`,
                    tone: 'failed' as const,
                    onClick: () => show('failed'),
                  },
                ]
              : []),
          ]}
        />
      )}

      {trace.steps.length === 0 ? (
        <div className="grid flex-1 place-items-center p-6">
          <EmptyState className="flex max-w-md flex-col items-center gap-2 rounded-surface border border-dashed border-line px-8 py-10 text-center">
            <h2 className="text-base font-bold text-ink-strong">No steps yet</h2>
            <p className="text-ui-small leading-relaxed text-ink-soft">
              The run’s steps show here as they begin.
            </p>
          </EmptyState>
        </div>
      ) : view === 'canvas' ? (
        canvas()
      ) : narrow ? (
        <div className="min-h-0 flex-1 overflow-y-auto bg-panel-solid">
          {pushed && selected ? (
            <div className="flex flex-col gap-2 px-2 py-3">
              <button
                type="button"
                aria-label="Back to the steps"
                onClick={() => setPushed(false)}
                className="inline-flex items-center gap-1 self-start rounded-control px-2 py-1 text-ui-small font-bold text-brand-fg hover:bg-tint/5"
              >
                <ChevronLeftIcon width={14} height={14} />
                {selectedStage?.name} · {stepsInStage.length} step
                {stepsInStage.length === 1 ? '' : 's'}
              </button>
              {panel}
            </div>
          ) : (
            list
          )}
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
          <aside aria-label="Steps" className="min-h-0 border-r border-line bg-panel-solid">
            {list}
          </aside>
          <div className="min-h-0 overflow-y-auto px-4 py-2">{panel}</div>
        </div>
      )}

      <CancelRunDialog
        runId={canceling ? trace.id : null}
        onClose={() => setCanceling(false)}
        onCancel={() => say(`Run ${trace.id} canceled`)}
      />
      <Toaster duration={3200} />
    </div>
  )
}
