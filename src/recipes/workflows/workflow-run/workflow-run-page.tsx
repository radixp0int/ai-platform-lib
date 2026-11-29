// One run of a workflow, as a page with two views (boards RunA1 to RunA3):
// Canvas, the React Flow map of the run, and Details, the full run details.
//
// A slim navy band holds the trail, the Canvas | Details toggle, the run's
// title and status, a line of facts and the stage bar, with counters for what
// needs you and what failed. Details lists every step grouped by stage
// (RunStepGroups) beside the selected step (TraceInspector): an approval bar or
// a failed step's bar on top, its facts, then Summary, Trace, Input and output
// and Raw span.
//
// A run that needs you opens on Details with that step selected; a failed step
// opens on Trace; a running run with nothing pending opens on Canvas; a
// finished run opens on Details with Run again.
import { ReactFlowProvider } from '@xyflow/react'
import { useMemo, useState } from 'react'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { Alert } from '../../../primitives/alert'
import { Breadcrumbs } from '../../../primitives/breadcrumbs'
import { Button } from '../../../primitives/button'
import { EmptyState } from '../../../primitives/empty-state'
import {
  ChevronLeftIcon,
  CopyIcon,
  DotsIcon,
  HistoryIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  RefreshIcon,
  WorkflowIcon,
  XIcon,
} from '../../../primitives/icons'
import { Menu, MenuItem, MenuSeparator } from '../../../primitives/menu'
import { Popover } from '../../../primitives/popover'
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
import type { Decision } from '../../../workflows/engine'
import { Toast, useToast } from '../../../primitives/toast'
import { VENDOR_RUN, type RunRecord } from '../fixtures/runs'
import { DEFAULT_LINKS, type WorkflowLinks } from '../links'
import type { RecipeState } from '../types'
import { graphOf, logOf, stageStates } from './run-graph'
import { CancelRunDialog } from '../../../workflows/components/cancel-run-dialog'
import { RunBand, RunBandButton } from '../../../workflows/components/run-band'
import { StepPreview } from '../../../workflows/components/step-preview'
import { LoadError } from '../../../components/load-error'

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
  const [preview, setPreview] = useState(false)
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
  const { message: toast, show: say } = useToast()

  const { graph, statuses } = useMemo(() => graphOf(run), [run])
  const logEntries = useMemo(() => logOf(run), [run])
  const stepTitles = useMemo(
    () => new Map(trace.steps.map((s) => [s.id, s.title] as [string, string])),
    [trace],
  )

  if (state !== 'ready') {
    return (
      <div className="flex h-full min-h-0 flex-col bg-canvas">
        <header className="bg-brand-900 px-7 py-4 text-white max-md:px-4">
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
            <h1 className="mt-2 text-[22px] font-light">Run unavailable</h1>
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
    <EmptyState className="grid h-full place-items-center p-8 text-center text-[13px] text-ink-soft">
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
      <RunBandButton
        aria-pressed={paused}
        onClick={() => {
          setPaused(!paused)
          say(`Run ${trace.id} ${paused ? 'resumed' : 'paused'}`)
        }}
      >
        {paused ? <PlayIcon width={13} height={13} /> : <PauseIcon width={13} height={13} />}
        {paused ? 'Resume run' : 'Pause run'}
      </RunBandButton>
    )

  const choose = (fn: () => void) => () => {
    setMenuOpen(false)
    fn()
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      <RunBand
        crumbs={[
          { label: 'Workflows', href: links.list },
          { label: trace.workflow, href: links.workflow(row) },
        ]}
        view={view}
        views={[
          { value: 'canvas', label: 'Canvas' },
          { value: 'details', label: 'Details' },
        ]}
        onViewChange={(next) => setView(next as RunView)}
        actions={
          <>
            {view === 'canvas' && (
              <RunBandButton
                iconOnly
                aria-label="Run log"
                title="Run log"
                aria-pressed={logOpen}
                aria-controls="wf-run-log"
                onClick={() => setLogOpen(!logOpen)}
              >
                <HistoryIcon width={14} height={14} />
              </RunBandButton>
            )}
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
                  trace.stages.length <= NAMED_STAGES ? trace.stages.map((s) => s.name) : undefined,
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

      {trace.steps.length === 0 ? (
        <div className="grid flex-1 place-items-center p-6">
          <EmptyState className="flex max-w-md flex-col items-center gap-2 rounded-surface border border-dashed border-line px-8 py-10 text-center">
            <h2 className="text-base font-bold text-ink-strong">No steps yet</h2>
            <p className="text-[13px] leading-relaxed text-ink-soft">
              The run’s steps show here as they begin.
            </p>
          </EmptyState>
        </div>
      ) : view === 'canvas' ? (
        <div className={`relative flex min-h-0 flex-1 flex-col ${EDGE_TOKENS}`}>
          <div className="relative min-h-0 flex-1">
            <ReactFlowProvider>
              <WorkflowCanvas
                graph={graph}
                statuses={statuses}
                selectedId={selectedId ?? null}
                onSelect={(id) => {
                  if (!id) return setPreview(false)
                  setSelectedId(id)
                  setPreview(true)
                }}
                selectedStageId={selected?.stageId ?? null}
                onSelectStage={() => undefined}
                stageFocusSeq={0}
              />
            </ReactFlowProvider>
            {preview && selected && (
              <StepPreview
                className="absolute right-4 bottom-4 z-10 w-[min(22rem,calc(100%-2rem))]"
                stage={selectedStage?.name}
                title={selected.title}
                mono={selected.mono}
                summary={selected.summary}
                onOpen={() => {
                  setView('details')
                  setPushed(true)
                }}
                onClose={() => setPreview(false)}
              />
            )}
          </div>
          <RunLog
            entries={logEntries}
            trimmed={0}
            open={logOpen}
            stepTitles={stepTitles}
            onSelectStep={(id) => {
              setSelectedId(id)
              setPreview(true)
            }}
            onClose={() => setLogOpen(false)}
          />
        </div>
      ) : narrow ? (
        <div className="min-h-0 flex-1 overflow-y-auto bg-panel-solid">
          {pushed && selected ? (
            <div className="flex flex-col gap-2 px-2 py-3">
              <button
                type="button"
                aria-label="Back to the steps"
                onClick={() => setPushed(false)}
                className="inline-flex items-center gap-1 self-start rounded-control px-2 py-1 text-[13px] font-bold text-brand-fg hover:bg-tint/5"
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
      <Toast>{toast}</Toast>
    </div>
  )
}
