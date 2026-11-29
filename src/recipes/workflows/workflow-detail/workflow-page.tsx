// One workflow, as a page (boards WfDetailB*): what it is, where its live run
// has got to, how every run of it is built, and how its runs have gone.
//
// The navy PageBand carries the description, a row of facts and Edit workflow /
// Start a run. Under it, a square status strip for the live run, then a card
// with three tabs. Overview is the shape as a diagram whose steps can be picked,
// the picked step's detail (what it needs and produces), the numbers, who
// decides, the systems it reaches, and what a run takes and hands back. Runs
// lists its runs, each opening that run's page; Versions holds the history.
//
// The workflow comes in as data, so a real one swaps the fixture for a request.
import { useState, type ReactNode } from 'react'
import { PageBand } from '../../../components/page-header'
import { Alert } from '../../../primitives/alert'
import { Button, ButtonLink } from '../../../primitives/button'
import { EmptyState } from '../../../primitives/empty-state'
import { ArrowRightIcon, PencilIcon, PlayIcon } from '../../../primitives/icons'
import { Skeleton } from '../../../primitives/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../primitives/tabs'
import { RunContract } from '../../../workflows/components/run-contract'
import { StageProgress } from '../../../workflows/components/stage-progress'
import { StartRunDialog } from '../../../workflows/components/start-run-dialog'
import type { StageStatus } from '../../../workflows/components/types'
import {
  WorkflowDiagram,
  type DiagramProgress,
} from '../../../workflows/components/workflow-diagram'
import { WorkflowRunsTable } from '../../../workflows/components/workflow-runs-table'
import {
  WorkflowApprovers,
  WorkflowStats,
  WorkflowSystems,
} from '../../../workflows/components/workflow-side-cards'
import {
  shapeLine,
  totalSteps,
  type WorkflowSpec,
} from '../../../workflows/components/workflow-spec'
import { WorkflowStepCard } from '../../../workflows/components/workflow-step-card'
import { WorkflowVersions } from '../../../workflows/components/workflow-versions'
import { Toast, useToast } from '../../../primitives/toast'
import { VENDOR_CONTRACT_LIVE, VENDOR_CONTRACT_SPEC } from '../fixtures/vendor-contract-review'
import { DEFAULT_LINKS, type WorkflowLinks } from '../links'
import type { RecipeState } from '../types'

export type WorkflowTab = 'overview' | 'runs' | 'versions'

/** The run the workflow has going: its number, what it is about and what it waits on. */
type LiveRunStrip = {
  runId: string
  subject: string
  /** "Stage 4 of 5, Approve · waiting on you, due in 3h 40m" */
  line: string
  /** Stages finished, counted from the start. The next one is where the run is. */
  stagesDone: number
  /** It waits on you: the strip offers Review. */
  needsYou: boolean
  /** The steps it finished and the one it is on, for the diagram. */
  progress: DiagramProgress
}

const VENDOR_LIVE: LiveRunStrip = {
  runId: '4821',
  subject: 'Harbor Street Supply Co.',
  line: 'Stage 4 of 5, Approve · waiting on you, due in 3h 40m',
  stagesDone: 3,
  needsYou: true,
  progress: VENDOR_CONTRACT_LIVE,
}

export type WorkflowPageProps = {
  /** The workflow to show. Defaults to the vendor contract review. */
  spec?: WorkflowSpec
  /** Its live run, or `null` for none. */
  live?: LiveRunStrip | null
  /** `loading` draws the page's frame; `unavailable` says it couldn't be loaded. */
  state?: RecipeState
  /** The tab to open on. */
  tab?: WorkflowTab
  /** The step picked on the diagram at first. Defaults to where the live run is. */
  step?: string
  links?: WorkflowLinks
  onRetry?: () => void
}

const card =
  'rounded-[14px] bg-panel-solid shadow-[0_0_0_1px_var(--line),0_18px_40px_-22px_var(--shadow-menu)]'

function Frame({
  links,
  name,
  children,
}: {
  links: WorkflowLinks
  name: string
  children: ReactNode
}) {
  return (
    <PageBand
      title={name}
      breadcrumbs={[
        { label: 'Overview', href: links.overview },
        { label: 'Automate' },
        { label: 'Workflows', href: links.list },
        { label: name },
      ]}
    >
      {children}
    </PageBand>
  )
}

export function WorkflowPage({
  spec = VENDOR_CONTRACT_SPEC,
  live = VENDOR_LIVE,
  state = 'ready',
  tab: initialTab = 'overview',
  step: initialStep,
  links = DEFAULT_LINKS,
  onRetry,
}: WorkflowPageProps) {
  const steps = spec.stages.flatMap((stage) =>
    stage.columns.flat().map((step) => ({ step, stage })),
  )
  const [tab, setTab] = useState<WorkflowTab>(initialTab)
  const [picked, setPicked] = useState(initialStep ?? live?.progress.current ?? steps[0]?.step.id)
  const [starting, setStarting] = useState(false)
  const [started, setStarted] = useState(false)
  const { message: toast, show: say } = useToast()

  if (state === 'loading') {
    return (
      <Frame links={links} name={spec.name}>
        <div
          role="status"
          aria-label="Loading the workflow"
          className={`${card} flex flex-col gap-4 p-5.5`}
        >
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      </Frame>
    )
  }
  if (state === 'unavailable') {
    return (
      <Frame links={links} name="Workflow unavailable">
        <EmptyState className={`${card} flex flex-col items-center gap-3 px-8 py-14 text-center`}>
          <h2 className="text-base font-bold text-ink-strong">This workflow couldn’t be loaded</h2>
          <p className="max-w-md text-[13px] leading-relaxed text-ink-soft">
            The workflow service didn’t answer. Runs already going carry on.
          </p>
          <div className="flex gap-2">
            <Button variant="primary" size="sm" onClick={onRetry}>
              Try again
            </Button>
            <ButtonLink variant="secondary" size="sm" href={links.list}>
              Back to Workflows
            </ButtonLink>
          </div>
        </EmptyState>
      </Frame>
    )
  }

  const row = { id: spec.id, runId: live?.runId }
  const current = steps.find((s) => s.step.id === picked) ?? steps[0]
  const titleOf = (id: string) => steps.find((s) => s.step.id === id)?.step.title
  const liveStage = steps.find((s) => s.step.id === live?.progress.current)?.stage
  const startRun = () => {
    setStarted(false)
    setStarting(true)
  }
  const segments: StageStatus[] = spec.stages.map((_, i) =>
    !live
      ? 'upcoming'
      : i < live.stagesDone
        ? 'done'
        : i === live.stagesDone
          ? 'current'
          : 'upcoming',
  )
  const detailsHref = live ? links.run(row, { view: 'details' }) : undefined
  // "See it in a run": the live run, or the latest one there is.
  const seeRun = live?.runId ?? spec.runs[0]?.id

  return (
    <PageBand
      title={spec.name}
      breadcrumbs={[
        { label: 'Overview', href: links.overview },
        { label: 'Automate' },
        { label: 'Workflows', href: links.list },
        { label: spec.name },
      ]}
      description={spec.description}
      facts={[
        { label: 'Owner', value: spec.owner },
        { label: 'Starts when', value: spec.startsWhen },
        { label: 'Version', value: spec.version },
        { label: 'Shape', value: shapeLine(spec) },
      ]}
      actions={
        <>
          <Button
            variant="inverse"
            icon={<PencilIcon width={15} height={15} />}
            onClick={() => say(`The editor for ${spec.name} would open here`)}
          >
            Edit workflow
          </Button>
          <Button
            variant="inverse-solid"
            icon={<PlayIcon width={14} height={14} />}
            onClick={startRun}
          >
            Start a run
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        {live && (
          <Alert
            variant="bar"
            tone={live.needsYou ? 'warning' : 'info'}
            icon={false}
            role="region"
            aria-label="Live run"
            title={`Live run · ${live.subject}`}
          >
            <span className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-2.5">
              <span className="flex min-w-[14rem] flex-1 flex-col gap-1.5">
                <StageProgress
                  label={`Stage ${live.stagesDone + 1} of ${spec.stages.length}`}
                  segments={segments}
                  current={live.needsYou ? 'waiting' : 'running'}
                  className="w-44"
                />
                <span className="text-[12.5px]">{live.line}</span>
              </span>
              {live.needsYou && (
                <ButtonLink
                  variant="primary"
                  size="sm"
                  href={links.run(row, { view: 'details', step: live.progress.current })}
                >
                  Review
                </ButtonLink>
              )}
              <ButtonLink variant="secondary" size="sm" href={detailsHref!}>
                Run details
              </ButtonLink>
              <ButtonLink variant="ghost" size="sm" href={links.run(row, { view: 'canvas' })}>
                Open live run
                <ArrowRightIcon width={13} height={13} />
              </ButtonLink>
            </span>
          </Alert>
        )}

        <section aria-label="Workflow" className={`${card} min-w-0`}>
          <Tabs value={tab} onValueChange={(next) => next && setTab(next as WorkflowTab)}>
            <TabsList aria-label="Workflow" className="px-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="runs" count={spec.runsTotal}>
                Runs
              </TabsTrigger>
              <TabsTrigger value="versions" count={spec.versions.length}>
                Versions
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="flex min-w-0 flex-col">
              <div className="flex min-w-0 flex-col gap-3 px-5.5 pt-5 pb-5.5 max-md:px-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
                  <div>
                    <h2 className="m-0 text-[15px] font-extrabold text-ink-strong">Shape</h2>
                    <p className="m-0 text-[12.5px] text-ink-soft">
                      Pick a step to see what it does, what it needs and who is involved.
                    </p>
                  </div>
                  {liveStage && (
                    <p className="m-0 text-[12.5px] text-ink-soft">
                      The live run is at {liveStage.name}
                      {live?.needsYou ? ', waiting on you.' : '.'}
                    </p>
                  )}
                </div>
                <WorkflowDiagram
                  stages={spec.stages}
                  label={`How every run is built: ${spec.stages.length} stages and ${totalSteps(spec)} steps`}
                  selectedId={current?.step.id}
                  onSelect={setPicked}
                  progress={live?.progress}
                />
              </div>
              {current && (
                <div className="border-y border-line bg-tint/4 px-5.5 py-5 max-md:px-3.5">
                  <WorkflowStepCard
                    layout="panel"
                    step={current.step}
                    stage={current.stage.name}
                    titleOf={titleOf}
                    actions={
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<PencilIcon width={13} height={13} />}
                          onClick={() => say(`Editing ${current.step.title} would open here`)}
                        >
                          Edit this step
                        </Button>
                        {seeRun && (
                          <ButtonLink
                            variant="secondary"
                            size="sm"
                            href={links.run(row, {
                              view: 'details',
                              step: current.step.id,
                              runId: seeRun,
                            })}
                          >
                            See it in a run
                          </ButtonLink>
                        )}
                      </>
                    }
                  />
                </div>
              )}
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] items-start gap-3.5 px-5.5 pt-4.5 max-md:px-3.5">
                <WorkflowStats stats={spec.stats} note={spec.statsNote} />
                <WorkflowApprovers approvers={spec.approvers} />
                <WorkflowSystems systems={spec.systems} />
              </div>
              <div className="@container px-5.5 pt-4.5 pb-5.5 max-md:px-3.5">
                <RunContract inputs={spec.inputs} outputs={spec.outputs} />
              </div>
            </TabsContent>

            <TabsContent value="runs" className="px-5.5 py-5 max-md:px-3.5">
              {spec.runs.length > 0 ? (
                <WorkflowRunsTable
                  runs={spec.runs}
                  stageCount={spec.stages.length}
                  total={spec.runsTotal}
                  rowTone={(run) => (run.state === 'waiting' ? 'warning' : undefined)}
                  hrefFor={(run) => links.run(row, { view: 'details', runId: run.id })}
                  onShowAll={() => say(`All ${spec.runsTotal} runs would open here`)}
                />
              ) : (
                <EmptyState className="flex flex-col items-center gap-3 rounded-dialog border border-dashed border-line px-6 py-12 text-center">
                  <h2 className="text-base font-bold text-ink-strong">No runs yet</h2>
                  <p className="text-[13px] text-ink-soft">
                    Runs show here once the workflow has started.
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<PlayIcon width={13} height={13} />}
                    onClick={startRun}
                  >
                    Start the first run
                  </Button>
                </EmptyState>
              )}
            </TabsContent>

            <TabsContent value="versions" className="px-5.5 py-5 max-md:px-3.5">
              <WorkflowVersions
                versions={spec.versions}
                nextVersion={spec.nextVersion}
                draftNote={spec.draftNote}
                onStartDraft={() => say(`A draft of ${spec.nextVersion} would start here`)}
                onCompare={(id) => say(`Comparing ${id} would open here`)}
              />
            </TabsContent>
          </Tabs>
        </section>
      </div>

      {starting && (
        <StartRunDialog
          open
          onOpenChange={setStarting}
          workflows={[{ id: spec.id, name: spec.name, inputs: spec.inputs }]}
          started={started}
          onStart={() => setStarted(true)}
          onOpenRun={() => {
            setStarting(false)
            if (live) links.go(links.run(row, { view: 'canvas' }))
          }}
        />
      )}
      <Toast>{toast}</Toast>
    </PageBand>
  )
}
