import { useId, useState } from 'react'
import { DataTable, type Column } from '../../components/data-table'
import { SectionCard } from '../../components/section-card'
import { Button, ButtonLink } from '../../primitives/button'
import { Field, FieldDescription, FieldLabel } from '../../primitives/field'
import { ListIcon, PencilIcon, PlayIcon, PlusIcon } from '../../primitives/icons'
import { Link } from '../../primitives/link'
import { Modal } from '../../primitives/modal'
import { Pill, type PillTone } from '../../primitives/pill'
import { SearchField } from '../../primitives/search-field'
import { SegmentedControl } from '../../primitives/segmented-control'
import { TextInput } from '../../primitives/text-input'
import { Textarea } from '../../primitives/textarea'
import {
  pillLabel,
  stageLine,
  type WorkflowRow,
  type WorkflowStatus,
} from '../workflows/fixtures/workflows'
import { VENDOR_CONTRACT_SPEC } from '../workflows/fixtures/vendor-contract-review'
import { linksFor } from '../workflows/links'

import type { WorkflowDefinition } from './overview-workflow-data'

const TONE: Record<WorkflowStatus, PillTone> = {
  needs: 'orange',
  waiting: 'orange',
  failed: 'danger',
  running: 'brand',
  idle: 'neutral',
}
type DisplayRow = WorkflowDefinition & { live?: WorkflowRow }

export function OverviewWorkflows({
  base,
  go,
  rows,
  definitions,
  onChange,
}: {
  base: string
  go: (href: string) => void
  rows: WorkflowRow[]
  definitions: WorkflowDefinition[]
  onChange: (next: WorkflowDefinition[]) => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [editor, setEditor] = useState<{ id?: string } | null>(null)
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const links = linksFor(base, go)
  const workflows: DisplayRow[] = definitions.map((definition) => ({
    ...definition,
    live: rows.find((row) => row.id === definition.id),
  }))
  const term = query.trim().toLocaleLowerCase()
  const shown = workflows.filter((workflow) => {
    const matches = `${workflow.name} ${workflow.description} ${workflow.live?.subject ?? ''}`
      .toLocaleLowerCase()
      .includes(term)
    return (
      matches &&
      (filter === 'all' ||
        (filter === 'live'
          ? !!workflow.live?.runId
          : filter === 'needs'
            ? ['needs', 'failed'].includes(workflow.live?.status ?? '')
            : workflow.draft))
    )
  })
  const editing = editor?.id ? definitions.find((workflow) => workflow.id === editor.id) : undefined
  const details = workflows.find((workflow) => workflow.id === detailsId)
  const columns: Column<DisplayRow>[] = [
    {
      id: 'name',
      header: 'Workflow',
      cell: (workflow) => (
        <span className="block min-w-0">
          <span className="block truncate font-bold text-ink-strong">{workflow.name}</span>
          <span className="mt-1 block truncate text-xs text-ink-soft">
            {workflow.draft ? 'Draft definition' : workflow.live?.version} ·{' '}
            {workflow.stages.length} stages
          </span>
          <span className="mt-1 block text-xs text-ink-soft md:hidden">
            {workflow.live ? pillLabel(workflow.live) : 'No live run'}
          </span>
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Live status',
      width: '160px',
      hideBelow: 'md',
      cell: (workflow) => (
        <Pill size="sm" tone={workflow.live ? TONE[workflow.live.status] : 'neutral'}>
          {workflow.live ? pillLabel(workflow.live) : 'No live run'}
        </Pill>
      ),
    },
    {
      id: 'run',
      header: 'Current run',
      width: '220px',
      hideBelow: 'lg',
      cell: (workflow) =>
        workflow.live?.runId ? (
          <span className="block">
            <span className="block truncate text-ui-small text-ink-strong">
              {workflow.live.subject}
            </span>
            <span className="mt-1 block truncate text-xs text-ink-soft">
              Run {workflow.live.runId} · {stageLine(workflow.live)}
            </span>
          </span>
        ) : (
          <span className="text-xs text-ink-soft">No run in progress</span>
        ),
    },
  ]
  return (
    <>
      <SectionCard
        title="Your workflows"
        description="Create workflows, follow live runs, and manage their definitions."
        action={
          <Button
            variant="primary"
            icon={<PlusIcon width={15} height={15} />}
            onClick={() => setEditor({})}
          >
            Create workflow
          </Button>
        }
        className="bg-panel-solid"
        footer={<Link href={links.list}>View all workflows and runs ›</Link>}
      >
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <SearchField
            type="search"
            label="Search workflows"
            placeholder="Search workflows or live runs…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            containerClassName="min-w-0 flex-[1_1_260px]"
          />
          <SegmentedControl
            label="Workflow view"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'live', label: 'Live runs' },
              { value: 'needs', label: 'Needs attention' },
              { value: 'drafts', label: 'Drafts' },
            ]}
            className="max-w-full overflow-x-auto"
          />
        </div>
        <DataTable
          caption="Overview workflows"
          rows={shown}
          columns={columns}
          rowId={(workflow) => workflow.id}
          minWidth="none"
          minBodyHeight="0px"
          actionsWidth="clamp(156px, 22vw, 260px)"
          rowActionsVisible="always"
          actionsHeader="visible"
          labels={{
            emptyTitle: filter === 'drafts' ? 'No workflow drafts' : 'No workflows match',
            emptyBody: 'Create a workflow or choose another view.',
          }}
          rowActions={(workflow) => (
            <div className="flex items-center justify-end gap-1">
              {workflow.live?.runId ? (
                <ButtonLink
                  size="sm"
                  variant="ghost"
                  href={links.run(workflow.live, { view: 'canvas' })}
                  aria-label={`Open live run for ${workflow.name}`}
                  title="Open live run"
                  icon={<PlayIcon width={14} height={14} />}
                >
                  <span className="max-lg:sr-only">Live</span>
                </ButtonLink>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled
                  aria-label={`No live run for ${workflow.name}`}
                  title="No live run"
                  icon={<PlayIcon width={14} height={14} />}
                >
                  <span className="max-lg:sr-only">Live</span>
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                aria-label={`View details for ${workflow.name}`}
                title="Workflow details"
                icon={<ListIcon width={14} height={14} />}
                onClick={() => setDetailsId(workflow.id)}
              >
                <span className="max-lg:sr-only">Details</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Edit workflow ${workflow.name}`}
                title="Edit workflow definition"
                icon={<PencilIcon width={14} height={14} />}
                onClick={() => setEditor({ id: workflow.id })}
              >
                <span className="max-lg:sr-only">Edit</span>
              </Button>
            </div>
          )}
        />
      </SectionCard>
      <p role="status" className="text-sm text-ink-soft">
        {message}
      </p>
      <Modal
        open={editor !== null}
        onOpenChange={(open) => !open && setEditor(null)}
        title={editing ? 'Edit workflow definition' : 'Create workflow'}
        description="Save a workflow draft. Existing live runs keep the definition they started with."
        size="lg"
      >
        {editor && (
          <WorkflowForm
            key={editor.id ?? 'new'}
            definition={editing}
            onCancel={() => setEditor(null)}
            onSave={(saved) => {
              onChange(
                editing
                  ? definitions.map((workflow) => (workflow.id === saved.id ? saved : workflow))
                  : [saved, ...definitions],
              )
              setMessage(`Saved ${saved.name} as a workflow draft`)
              setEditor(null)
            }}
          />
        )}
      </Modal>
      <Modal
        open={!!details}
        onOpenChange={(open) => !open && setDetailsId(null)}
        title={details?.name ?? 'Workflow details'}
        description={details?.description}
        size="lg"
      >
        {details && (
          <div className="flex flex-col gap-5">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-ink-soft">Definition</dt>
                <dd className="mt-1 font-semibold text-ink-strong">
                  {details.draft ? 'Draft' : details.live?.version}
                </dd>
              </div>
              <div>
                <dt className="text-ink-soft">Starts when</dt>
                <dd className="mt-1 text-ink-strong">{details.startsWhen}</dd>
              </div>
            </dl>
            <section aria-label="Workflow stages">
              <h3 className="mb-3 text-sm font-bold text-ink-strong">Stage plan</h3>
              <ol className="flex flex-col gap-2">
                {details.stages.map((stage, index) => (
                  <li
                    key={index}
                    className="flex items-center gap-3 rounded-control bg-tint/5 px-3 py-2 text-sm text-ink-strong"
                  >
                    <span className="text-xs text-ink-soft">{index + 1}</span>
                    {stage}
                  </li>
                ))}
              </ol>
            </section>
            {details.live?.runId && (
              <section className="rounded-control border border-line p-3">
                <h3 className="text-sm font-bold text-ink-strong">Live run {details.live.runId}</h3>
                <p className="mt-1 text-sm text-ink-soft">
                  {details.live.subject} · {pillLabel(details.live)}
                </p>
                <p className="mt-1 text-xs text-ink-soft">{details.live.now}</p>
              </section>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
              {details.id === VENDOR_CONTRACT_SPEC.id && (
                <ButtonLink variant="secondary" href={links.workflow({ id: details.id })}>
                  Open full workflow
                </ButtonLink>
              )}
              {details.live?.runId && (
                <ButtonLink variant="primary" href={links.run(details.live, { view: 'canvas' })}>
                  Open live run
                </ButtonLink>
              )}
              {details.live?.runId && (
                <ButtonLink variant="secondary" href={links.run(details.live, { view: 'details' })}>
                  Run details
                </ButtonLink>
              )}
              <Button
                variant="secondary"
                onClick={() => {
                  setDetailsId(null)
                  setEditor({ id: details.id })
                }}
              >
                Edit definition
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

function WorkflowForm({
  definition,
  onCancel,
  onSave,
}: {
  definition?: WorkflowDefinition
  onCancel: () => void
  onSave: (saved: WorkflowDefinition) => void
}) {
  const id = useId()
  const [name, setName] = useState(definition?.name ?? '')
  const [description, setDescription] = useState(definition?.description ?? '')
  const [startsWhen, setStartsWhen] = useState(
    definition?.startsWhen ?? 'A person starts the workflow',
  )
  const [plan, setPlan] = useState(definition?.stages.join('\n') ?? 'Intake\nProcess\nReview')
  const stages = plan
    .split('\n')
    .map((stage) => stage.trim())
    .filter(Boolean)
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (name.trim() && startsWhen.trim() && stages.length)
          onSave({
            id: definition?.id ?? crypto.randomUUID(),
            name: name.trim(),
            description: description.trim(),
            startsWhen: startsWhen.trim(),
            stages,
            draft: true,
          })
      }}
    >
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>Workflow name</FieldLabel>
        <TextInput
          id={`${id}-name`}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Document review"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-description`}>Description</FieldLabel>
        <Textarea
          id={`${id}-description`}
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What does this workflow do?"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-trigger`}>Starts when</FieldLabel>
        <TextInput
          id={`${id}-trigger`}
          required
          value={startsWhen}
          onChange={(event) => setStartsWhen(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-stages`}>Workflow stages</FieldLabel>
        <Textarea
          id={`${id}-stages`}
          required
          rows={5}
          value={plan}
          onChange={(event) => setPlan(event.target.value)}
        />
        <FieldDescription>One stage per line, in the order they run.</FieldDescription>
      </Field>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          variant="primary"
          type="submit"
          disabled={!name.trim() || !startsWhen.trim() || !stages.length}
        >
          Save workflow draft
        </Button>
      </div>
    </form>
  )
}
