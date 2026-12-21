import { PageBand } from '../../../components/page-header'
import {
  ReviewSection,
  ReviewSections,
  Wizard,
  WizardFields,
  type WizardStep,
} from '../../../components/wizard'
import { DEMO_USER } from '../../../fixtures/platform/user'
import { ChoiceCard } from '../../../primitives/choice-card'
import { IngestionIcon, PlugIcon } from '../../../primitives/icons'
import { Select } from '../../../primitives/select'
import { TextInput } from '../../../primitives/text-input'
import { toast } from '../../../primitives/toast'
import {
  KIND_LABEL,
  type Source,
  type SourceKind,
  type SourceSchedule,
} from '../../ingestion/ingestion.fixtures'
import { usePlatform } from '../platform-context'

type Draft = Pick<Source, 'name' | 'kind' | 'endpoint' | 'schedule'>

const scheduleOptions: { value: SourceSchedule; label: string }[] = [
  { value: 'manual', label: 'Manual' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
]

const choices = [
  {
    value: 'api',
    label: 'Connect an API',
    description: 'Pull records from another system on a schedule.',
    icon: <PlugIcon />,
  },
  {
    value: 'upload',
    label: 'Upload documents',
    description: 'Add files from your computer.',
    icon: <IngestionIcon />,
  },
] as const

/**
 * Drafts kept with Save progress, by tenant. A real app would send these to its
 * server; here they last until the page is reloaded.
 */
const savedDrafts = new Map<string, Draft>()

const waitForDemoRequest = async (signal: AbortSignal) => {
  await new Promise((resolve) => setTimeout(resolve, 350))
  signal.throwIfAborted()
}

const scheduleLabel = (schedule?: SourceSchedule) =>
  scheduleOptions.find(({ value }) => value === schedule)?.label ?? 'Manual'

export function WizardPage({
  sourceId,
  initialKind,
  sources,
  onSave,
}: {
  sourceId?: string
  initialKind: SourceKind
  sources: Source[]
  onSave: (source: Source) => void
}) {
  const { tenant, base, go } = usePlatform()
  const existing = sources.find((source) => source.id === sourceId)
  const leave = () => go(`${base}/ingestion`)

  const steps: WizardStep<Draft>[] = [
    {
      id: 'source',
      title: 'Source',
      description: sourceId ? 'Update this source.' : 'Choose what to add.',
      summary: (data) => data.name.trim() || undefined,
      render: ({ data, setData }) => (
        <WizardFields>
          {!sourceId && (
            <fieldset className="col-span-full grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">Source type</legend>
              {choices.map(({ value, label, description, icon }) => (
                <ChoiceCard
                  key={value}
                  type="radio"
                  name="source-kind"
                  checked={data.kind === value}
                  onChange={() => setData((draft) => ({ ...draft, kind: value }))}
                  icon={icon}
                  label={label}
                  description={description}
                />
              ))}
            </fieldset>
          )}
          <label className="flex flex-col gap-1.5 text-ui-small font-semibold text-ink">
            Source name
            <TextInput
              value={data.name}
              onChange={(event) => setData({ ...data, name: event.target.value })}
              placeholder="Name this source"
            />
          </label>
        </WizardFields>
      ),
    },
    {
      id: 'connect',
      title: 'Connect',
      description: 'Point the source at the API it should read from.',
      summary: (data) => data.endpoint?.trim() || 'No URL yet',
      skip: (data) => data.kind !== 'api',
      render: ({ data, setData }) => (
        <label className="flex flex-col gap-1.5 text-ui-small font-semibold text-ink">
          API URL (optional)
          <TextInput
            type="url"
            value={data.endpoint ?? ''}
            onChange={(event) => setData({ ...data, endpoint: event.target.value })}
            placeholder="https://example.com/data"
          />
        </label>
      ),
    },
    {
      id: 'schedule',
      title: 'Schedule',
      description: 'Choose how often this source syncs.',
      summary: (data) => scheduleLabel(data.schedule),
      render: ({ data, setData }) => (
        <WizardFields>
          <Select
            label="Sync frequency"
            options={scheduleOptions}
            value={data.schedule ?? 'manual'}
            onChange={(value) =>
              setData({
                ...data,
                schedule: scheduleOptions.find((option) => option.value === value)?.value,
              })
            }
          />
        </WizardFields>
      ),
    },
    {
      id: 'review',
      title: 'Review',
      description: `Check the details, then ${sourceId ? 'save your changes' : 'add the source'}.`,
      render: ({ data, goTo }) => (
        <ReviewSections>
          <ReviewSection
            title="Source"
            editLabel="Edit source"
            onEdit={() => goTo('source', { returnTo: 'review' })}
            rows={[
              ['Name', data.name.trim() || 'Not entered'],
              ['Type', KIND_LABEL[data.kind]],
            ]}
          />
          {data.kind === 'api' && (
            <ReviewSection
              title="Connection"
              editLabel="Edit connection"
              onEdit={() => goTo('connect', { returnTo: 'review' })}
              rows={[['API URL', data.endpoint?.trim() || 'Not entered']]}
            />
          )}
          <ReviewSection
            title="Schedule"
            editLabel="Edit schedule"
            onEdit={() => goTo('schedule', { returnTo: 'review' })}
            rows={[['Sync frequency', scheduleLabel(data.schedule)]]}
          />
        </ReviewSections>
      ),
    },
  ]

  return (
    <PageBand
      title={sourceId ? 'Edit source' : 'Add source'}
      description={
        sourceId
          ? 'Change what the assistant reads from this source.'
          : 'Add documents or connect an API the assistant can read.'
      }
    >
      <Wizard<Draft, Source>
        steps={steps}
        stepNavigation="visited"
        note={`Sources stay inside ${tenant.name}; other tenants never see them.`}
        {...(sourceId
          ? {
              loadData: async (signal) => {
                await waitForDemoRequest(signal)
                if (!existing) throw new Error('This source could not be found.')
                const { name, kind, endpoint, schedule } = existing
                return { name, kind, endpoint, schedule }
              },
            }
          : {
              initialData: savedDrafts.get(tenant.id) ?? {
                kind: initialKind,
                name: '',
                schedule: 'manual',
              },
            })}
        onSaveProgress={
          sourceId
            ? undefined
            : async (data, signal) => {
                await waitForDemoRequest(signal)
                savedDrafts.set(tenant.id, data)
              }
        }
        validate={(data) => {
          if (!data.name.trim()) throw new Error('Enter a source name before saving.')
          const endpoint = data.endpoint?.trim()
          if (data.kind === 'api' && endpoint) {
            const url = URL.parse(endpoint)
            if (url?.protocol !== 'https:' && url?.protocol !== 'http:') {
              throw new Error('Enter an API URL that starts with https:// or http://.')
            }
          }
        }}
        onSubmit={async (data, signal): Promise<Source> => {
          await waitForDemoRequest(signal)
          const name = data.name.trim()
          if (
            sources.some(
              (source) =>
                source.id !== sourceId && source.name.toLowerCase() === name.toLowerCase(),
            )
          ) {
            throw new Error('A source with that name already exists. Choose another name.')
          }
          return {
            id: existing?.id ?? crypto.randomUUID(),
            status: existing?.status ?? 'queued',
            documents: existing?.documents ?? 0,
            owner: existing?.owner ?? DEMO_USER.name,
            synced: existing?.synced ?? '',
            ...data,
            name,
            endpoint: data.kind === 'api' ? data.endpoint?.trim() : undefined,
          }
        }}
        onSuccess={(source) => {
          savedDrafts.delete(tenant.id)
          onSave(source)
          toast.success(sourceId ? 'Source updated' : 'Source added')
          leave()
        }}
        onCancel={leave}
        submitLabel={sourceId ? 'Save changes' : 'Add source'}
      />
    </PageBand>
  )
}
