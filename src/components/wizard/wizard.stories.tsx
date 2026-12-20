import type { Meta, StoryObj } from '@storybook/react-vite'
import { useMemo } from 'react'
import { fn } from 'storybook/test'
import { DescriptionList } from '../../primitives/description-list'
import { TextInput } from '../../primitives/text-input'
import { Toaster } from '../../primitives/toast'
import { PageBand } from '../page-header'
import { Wizard } from './wizard'
import type { WizardProps, WizardStep } from './types'
import { workspaceSteps } from './workspace.example'
import { checkWorkspace, emptyWorkspace, type WorkspaceDraft } from './workspace.model.example'

type Draft = { name: string; owner: string }

const pause = (_data: Draft, signal: AbortSignal) =>
  new Promise<void>((resolve) => setTimeout(resolve, 600)).then(() => signal.throwIfAborted())

const field = (label: string, key: keyof Draft, placeholder: string): WizardStep<Draft>['render'] =>
  function Field({ data, setData }) {
    return (
      <label className="flex flex-col gap-1.5 text-ui-small font-semibold text-ink">
        {label}
        <TextInput
          value={data[key]}
          onChange={(event) => setData({ ...data, [key]: event.target.value })}
          placeholder={placeholder}
        />
      </label>
    )
  }

const steps: WizardStep<Draft>[] = [
  {
    id: 'details',
    title: 'Details',
    description: 'Name the record so people can find it.',
    summary: (data) => data.name.trim() || undefined,
    render: field('Name', 'name', 'Quarterly report'),
  },
  {
    id: 'owner',
    title: 'Owner',
    description: 'Who looks after it.',
    summary: (data) => data.owner.trim() || undefined,
    render: field('Owner', 'owner', 'Priya Raman'),
  },
  {
    id: 'review',
    title: 'Review',
    description: 'Check the details, then create the record.',
    render: ({ data }) => (
      <DescriptionList
        rows={[
          ['Name', data.name.trim() || 'Not entered'],
          ['Owner', data.owner.trim() || 'Not entered'],
        ]}
      />
    ),
  },
]

type StoryProps = Omit<WizardProps<Draft, void>, 'initialData' | 'loadData'> & {
  initialData?: Draft
  /** Hold the draft back, to show the card while it loads. */
  loading?: boolean
}

/** A wizard over one draft, with the load-or-start choice made by a flag so stories can set it as an arg. */
function DraftWizard({ initialData = { name: '', owner: '' }, loading, ...props }: StoryProps) {
  return loading ? (
    <Wizard {...props} loadData={() => new Promise<Draft>(() => undefined)} />
  ) : (
    <Wizard {...props} initialData={initialData} />
  )
}

const meta = {
  title: 'Components/Wizard',
  component: DraftWizard,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, { parameters }) =>
      // A story in a band brings its own page, so it needs no padded frame.
      parameters.band ? (
        <div className="min-h-dvh bg-canvas">
          <Story />
          <Toaster />
        </div>
      ) : (
        <div className="min-h-dvh bg-canvas px-8 py-10 max-sm:px-4">
          <div className="mx-auto max-w-[1116px]">
            <Story />
          </div>
          <Toaster />
        </div>
      ),
  ],
  args: {
    steps,
    onSubmit: pause,
    onCancel: fn(),
    submitLabel: 'Create record',
    note: 'Records stay inside your tenant.',
  },
} satisfies Meta<typeof DraftWizard>

export default meta
type Story = StoryObj<typeof meta>

/** The stepper runs across the top of the card. Use it for flows of three to six steps. */
export const Horizontal: Story = {}

/** The stepper runs down the side. It suits a short flow, and gives way to the strip on a narrow screen. */
export const Vertical: Story = { args: { orientation: 'vertical' } }

/** The wizard inside a page's title band, as a titled page does. Used by the band stories. */
const inBand =
  (
    width: 'full' | 'compact' = 'full',
    title = 'Add record',
    description = 'Name the record, say who owns it, then check it.',
  ) =>
  (Story: () => React.ReactElement) => (
    <PageBand title={title} description={description} width={width}>
      <Story />
    </PageBand>
  )

/**
 * The steps move up into the page's band as a row of bars: green once finished, white for the
 * step in view, dim for those to come. The card then holds only the step. It needs a
 * `PageBand` around the wizard, and falls back to the strip anywhere else. The step's
 * heading and description are a bar across the top of the card, and the note sits under
 * the fields.
 */
export const InBand: Story = {
  args: {
    orientation: 'band',
    stepNavigation: 'visited',
    initialData: { name: 'Quarterly report', owner: '' },
    onSaveProgress: pause,
  },
  parameters: { band: true },
  decorators: [inBand()],
}

/** If the save fails, the step in view turns red in the band and the reason shows above the fields. */
export const InBandSubmitFails: Story = {
  args: {
    orientation: 'band',
    stepNavigation: 'visited',
    initialData: { name: 'Quarterly report', owner: 'Priya Raman' },
    onSubmit: async () => {
      await pause({ name: '', owner: '' }, new AbortController().signal)
      throw new Error('A record with that name already exists. Choose another name.')
    },
    // The reason already shows above the fields, so no toast repeats it.
    onError: fn(),
  },
  parameters: { band: true },
  decorators: [inBand()],
}

/**
 * `sidePanel` puts the heading, description and note in a column beside the fields, from
 * `xl` (1280px). Below that they stack as usual. It needs the full page width.
 */
export const SidePanel: Story = { args: { sidePanel: true } }

/** Steps already reached can be picked. The numbers become buttons once there is somewhere to go. */
export const ClickableSteps: Story = {
  args: { stepNavigation: 'visited', initialData: { name: 'Quarterly report', owner: '' } },
}

/** Any step can be picked from the start, for editing a record that is already complete. */
export const AnyStepClickable: Story = {
  args: { stepNavigation: 'any', initialData: { name: 'Quarterly report', owner: 'Priya Raman' } },
}

/** Save progress keeps the draft without validating it, so it can be picked up later. */
export const SaveProgress: Story = {
  args: { stepNavigation: 'visited', onSaveProgress: pause },
}

/** When keeping the draft fails, the reason shows and nothing is lost. */
export const SaveProgressFails: Story = {
  args: {
    onSaveProgress: async () => {
      throw new Error('You are offline. Your draft is still here.')
    },
  },
}

export const ValidationFails: Story = {
  args: {
    initialData: { name: '', owner: '' },
    validate: (data) => {
      if (!data.name.trim()) throw new Error('Enter a name before creating the record.')
    },
  },
}

const noticeSteps: WizardStep<Draft>[] = [
  {
    ...steps[0],
    notices: ({ name }) => [
      {
        tone: 'info',
        title: 'Names are public',
        body: 'Everyone in your tenant can see the name.',
      },
      ...(name.trim() && name.trim().length < 3
        ? [
            {
              tone: 'warning' as const,
              title: 'That name is very short',
              body: 'Short names are hard to find later.',
            },
          ]
        : []),
      // Something that must stay in view carries no close button.
      {
        tone: 'warning',
        title: 'A record cannot be renamed once it is created',
        dismissible: false,
      },
    ],
  },
  steps[1],
  steps[2],
]

/**
 * Notices are advice, so each has a close button: it stays closed while the same words are
 * showing, and shows again if they change. Close "That name is very short", then edit the
 * name and it returns with the new words. A notice with `dismissible: false` stays, and an
 * error from a failed check never has a close button.
 */
export const ClosableNotices: Story = {
  args: { steps: noticeSteps, initialData: { name: 'Qr', owner: '' } },
}

/** The card holds its place while the draft loads. */
export const Loading: Story = { args: { loading: true } }

const filledWorkspace: WorkspaceDraft = {
  name: 'Orion support',
  code: 'ORION',
  description: 'Where the support team looks things up during a call.',
  connectors: [
    {
      id: 'orders',
      name: 'Orders API',
      kind: 'rest',
      config: JSON.stringify(
        {
          baseUrl: 'https://api.example.com/v1',
          auth: { type: 'bearer', token: 'sk_live_51Hx9' },
          pollMinutes: 60,
        },
        null,
        2,
      ),
    },
  ],
  templateIds: ['support', 'knowledge'],
}

/** A larger flow: details, JSON connectors, templates picked in a table, then a Review. */
function WorkspaceWizard({
  initialData = emptyWorkspace,
  taken = false,
  orientation,
}: {
  initialData?: WorkspaceDraft
  taken?: boolean
  orientation?: WizardProps<WorkspaceDraft, void>['orientation']
}) {
  return (
    <Wizard<WorkspaceDraft, void>
      steps={useMemo(() => workspaceSteps(), [])}
      initialData={initialData}
      orientation={orientation}
      stepNavigation="visited"
      note="Workspaces stay private to your organisation until you share them."
      validate={checkWorkspace}
      onSaveProgress={(_data, signal) =>
        new Promise<void>((resolve) => setTimeout(resolve, 700)).then(() => signal.throwIfAborted())
      }
      onSubmit={(data, signal) =>
        new Promise<void>((resolve) => setTimeout(resolve, 1800)).then(() => {
          signal.throwIfAborted()
          if (taken) throw new Error(`The code name ${data.code} is already taken. Choose another.`)
        })
      }
      onCancel={fn()}
      // The message already shows above the fields, so no toast repeats it.
      onError={fn()}
      submitLabel="Create workspace"
      submittingLabel="Creating…"
      successMessage="Workspace created."
    />
  )
}

/**
 * Four steps with real content. Try pressing Next on each one empty to see the
 * checks: a required name, a connector that is not valid JSON, no template chosen.
 * The Data connectors step shows an empty page, and Templates warns, without
 * blocking, when one needs a connector that has not been added.
 */
export const Workspace: Story = { render: () => <WorkspaceWizard /> }

/** Everything filled in, with every step open for picking, to read the Review. */
export const WorkspaceFilled: Story = {
  render: () => <WorkspaceWizard initialData={filledWorkspace} />,
}

/** The final button holds its place and spins while the workspace is created; everything else goes quiet. Here the save then fails. */
export const WorkspaceCodeTaken: Story = {
  render: () => <WorkspaceWizard initialData={filledWorkspace} taken />,
}

/**
 * The workspace flow on a full-width page. The Basics step puts the name and the code name
 * side by side with `WizardFields`, and the description takes the whole row.
 */
export const WorkspaceFullWidth: Story = {
  render: () => <WorkspaceWizard orientation="band" initialData={filledWorkspace} />,
  parameters: { band: true },
  decorators: [
    inBand('full', 'Add workspace', 'Name it, connect its data, then choose templates.'),
  ],
}

/**
 * The same flow on a compact page (`width="compact"` on the `PageBand`). The title, the steps
 * and the card narrow together to about 900px, and the fields fall to one column.
 */
export const WorkspaceCompact: Story = {
  render: () => <WorkspaceWizard orientation="band" initialData={filledWorkspace} />,
  parameters: { band: true },
  decorators: [
    inBand('compact', 'Add workspace', 'Name it, connect its data, then choose templates.'),
  ],
}
