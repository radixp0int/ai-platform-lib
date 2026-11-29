# Workflows

A multi-step agentic run on a React Flow canvas, with a human in the loop.
Reusable components and the run engine are exported from
`ai-platform-lib/workflows`. The complete screens are Storybook recipes under
**Recipes** (Workflows, Workflow detail and Workflow run); they show how a host
composes the components on sample data.

For the component contracts and a minimal canvas host, see [Canvas](./canvas.md).
For the rendering, selection, and source boundaries, see [Design](./design.md).

## What the components and the engine do

No one recipe shows all of these; each component's stories do.

- **Follow a run.** Steps move through `queued → running → done`, stages tick
  over, and node result lines fill in as work finishes.
- **Read the run log.** `RunLog` is a drawer under the canvas with the source's
  events. Rows naming a step select it.
- **Pick a stage.** `RunSidebar` and the lane headers both select a stage, so a
  host can show its summary and frame it on the canvas.
- **Answer a gate.** Waiting steps appear in the outline's "Needs you". The
  inspector shows the decisions that the source accepts and records the answer
  and note.
- **Control the run.** Pause, resume, and restart are source operations.
- **Fold stages.** Any stage folds to a column of status bars, from its lane
  header, its folded node, or the eye beside it in the outline. Nodes also drop
  content as zoom decreases.
- **Change run.** Given a list of other runs, the outline gains a Recent tab.

## Sources

A source pushes `RunEvent`s into the reducer and implements decisions and run
controls. Production hosts supply their own source or use
`createWsRunSource(url)` for the existing wire protocol. The socket connection,
URL, and app routing belong to the host.

`createStaticRunSource()` supplies the authored vendor contract review run
without a server. Machine work completes immediately and the human approval
stays interactive. The component stories draw its snapshot; no recipe drives
`useRun` today.

## Inputs and outputs

Every step can declare `io`: inputs that name where they come from (an earlier
step's output, or the run's own inputs) and typed outputs that carry a value
once produced. A workflow declares its start inputs and its outputs on
`VariantInfo`; `run.start` carries the values the start form collected, and a
snapshot restates them as `WireRun.inputs`.

| Addition                          | Where                                                     |
| --------------------------------- | --------------------------------------------------------- |
| `WireStep.io`, `StepPatch.io`     | A step's inputs and outputs; a whole replacement on patch |
| `WireRun.inputs`                  | The values the run was started with                       |
| `VariantInfo.inputs` / `.outputs` | The start form's fields, and what the run hands back      |
| `run.start` `inputs`              | The start form's values, by input name                    |
| `run.error` `MISSING_INPUT`       | A required input was empty; `INVALID_INPUT` if unreadable |

All of it is optional on read, so a server without it still works: no `io`
means no I/O block, and no inputs means a workflow starts without a form.
**These are wire changes:** `workflow-ws-server/src/types.ts` and
`chat-workflow-mock-api` need the same types before they send any of it.

## The runs list

**Recipes / Workflows** is every workflow and its live run: a `PageBand` over a
`DataGrid`. Each row has a status pill, a stage bar (`StageProgress`, one
continuous bar past twelve stages), what is happening now and its actions. A row
that waits on a person has an amber edge, and one with a failed step a red edge
(`rowTone`). Its chevron opens the row into a `RunGlance`: the stage line and
step chain around the current step, what the run waits on and the latest events.

## The workflow detail page

**Recipes / Workflow detail** is the page behind one row of that list.

A `PageBand` carries the name, the description, the facts that identify the
workflow, Edit workflow and Start a run. Under it a status strip links to the
run in progress. Three tabs follow:

- **Overview** shows how every run is built (`WorkflowDiagram`, every step named
  and pickable, with a Needs / Produces panel), the numbers, who decides and the
  connected systems (`WorkflowStats`, `WorkflowApprovers`, `WorkflowSystems`),
  and what a run needs to start and hands back (`RunContract`).
- **Runs** (`WorkflowRunsTable`) lists the latest runs; each opens its run page.
- **Versions** (`WorkflowVersions`) lists the versions under "Start a draft".

The page takes a `WorkflowSpec` as data (`components/workflow-spec`): stages with
their steps, typed inputs and outputs, approvers, systems, stats, runs and
versions. The recipe draws its stages with `WorkflowDiagram`. For other layouts,
`shapeOf` turns a spec into the blueprint `WorkflowShape` draws, and
`WorkflowStageList` lists what each stage does. The library's worked example is
the vendor contract review, `VENDOR_REVIEW_SPEC`; its step and stage ids and step
I/O are the scripted run's own.

## The run page and the trace

**Recipes / Workflow run** is one run with two views: Canvas, the React Flow map
of the run, and Details, every step grouped by stage (`RunStepGroups`) beside the
selected step (`TraceInspector`). It reads one run's **trace**: what each step
did, how long it took, and what went in and came out.

The trace components also compose on their own. A row of stage tiles
(`TraceStageStrip`) says where the run is. The steps of the chosen stage
(`TraceStepList`) sit beside one step opened up (`TraceInspector`): the calls it
made against the clock (`TraceSequence`), an agent's own account of its
reasoning, its input and output, and the raw record.

They take a `RunTrace` as data (`components/run-trace`): stages, and steps with
their status, timings, calls and token usage. Nothing in it is on the run wire
protocol yet, so a host supplies a trace from its own request.
`summarizeStages`, `currentStageId` and `currentStepId` derive what the tiles
and an opening view read. The vendor contract review for Harbor Street Supply Co.,
`VENDOR_REVIEW_TRACE`, is twenty-three minutes in and waiting on its buyer. It
exercises work in parallel, a review skipped because the contract is too small,
and minutes of waiting on a person. `VENDOR_REVIEW_TRACE_REGISTRY_FAILED` is the
same run with the registry pull timed out and the run carried on past it. Neither
loads React Flow.

The app shell routes between the three pages: `/workflows`, `/workflows/<id>` and
`/workflows/<id>/runs/<run>` (`src/recipes/workflows/links.ts`). A host does the
same with its router.

## Source layout

```
src/workflows/
  components/  canvas kit, panels, and shared workflow contracts
  engine/      wire types, placement, reducer, hooks, and run sources
  fixtures/    the authored vendor review run and story data
src/recipes/workflows/
               the three screens: composition and selection
```
