import type { Meta, StoryObj } from '@storybook/react-vite'
import { useMemo, useRef, useState } from 'react'
import { fn } from 'storybook/test'
import { Button } from '../../primitives/button'
import { DescriptionList } from '../../primitives/description-list'
import { Field, FieldError, FieldLabel } from '../../primitives/field'
import { TextInput } from '../../primitives/text-input'
import { Toaster } from '../../primitives/toast'
import { PageBand } from '../page-header'
import { WizardFieldErrors } from './field-errors'
import { ReviewSection, ReviewSections } from './review-section'
import { Wizard } from './wizard'
import type { WizardHandle, WizardProps, WizardStep } from './types'
import { workspaceSteps } from './workspace.example'
import { checkWorkspace, emptyWorkspace, type WorkspaceDraft } from './workspace.model.example'

type Draft = { name: string; owner: string }

const pause = (_data: Draft, signal: AbortSignal) =>
  new Promise<void>((resolve) => setTimeout(resolve, 600)).then(() => signal.throwIfAborted())

const field = (label: string, key: keyof Draft, placeholder: string): WizardStep<Draft>['render'] =>
  function DraftField({ data, setData, errors }) {
    const id = `draft-${key}`
    return (
      <Field data-invalid={Boolean(errors[key])}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <TextInput
          id={id}
          value={data[key]}
          onChange={(event) => setData({ ...data, [key]: event.target.value })}
          placeholder={placeholder}
          aria-invalid={Boolean(errors[key])}
          aria-describedby={errors[key] ? `${id}-error` : undefined}
        />
        {errors[key] && <FieldError id={`${id}-error`}>{errors[key]}</FieldError>}
      </Field>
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

/** A work email, as the stories below ask for one: the `pattern` and the words for when it is not met. */
const emailPattern = '[^@\\s]+@[^@\\s]+\\.[^@\\s]+'
const emailTitle = 'Enter an email address, such as name@example.com.'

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

/**
 * Where a story sits. By default every story is inside a page's title band, as the wizard is on a
 * titled page, and its steps are drawn there. `page: false` leaves the band out, to show the
 * wizard on its own; an object sets the band's words or its `width`.
 */
type PageParameter = false | { width?: 'full' | 'compact'; title?: string; description?: string }

const meta = {
  title: 'Components/Wizard',
  component: DraftWizard,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, { parameters }) => {
      const page = parameters.page as PageParameter | undefined
      return page === false ? (
        <div className="min-h-dvh bg-canvas px-8 py-10 max-sm:px-4">
          <div className="mx-auto max-w-[1116px]">
            <Story />
          </div>
          <Toaster />
        </div>
      ) : (
        // The band brings its own page, so it needs no padded frame.
        <div className="min-h-dvh bg-canvas">
          <PageBand
            title={page?.title ?? 'Add record'}
            description={page?.description ?? 'Name the record, say who owns it, then check it.'}
            width={page?.width ?? 'full'}
          >
            <Story />
          </PageBand>
          <Toaster />
        </div>
      )
    },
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

/**
 * The steps are a row of bars in the page's title band: green once finished, white for the step
 * in view, dim for those to come. The card then holds only the step. Its heading and description
 * are a bar across the top, and the note sits under the fields.
 */
export const Default: Story = {
  args: {
    stepNavigation: 'visited',
    initialData: { name: 'Quarterly report', owner: '' },
    onSaveProgress: pause,
  },
}

/**
 * With no `PageBand` around it, such as in a dialog, the wizard draws the same band across
 * the top of its own card, so it looks the same.
 */
export const OnItsOwn: Story = { parameters: { page: false } }

/** The stepper runs down the side. It suits a short flow, and gives way to a strip on a narrow screen. */
export const Vertical: Story = { args: { orientation: 'vertical' } }

/** If the save fails, the step in view turns red in the band and the reason shows above the fields. */
export const SubmitFails: Story = {
  args: {
    stepNavigation: 'visited',
    initialData: { name: 'Quarterly report', owner: 'Priya Raman' },
    onSubmit: async () => {
      await pause({ name: '', owner: '' }, new AbortController().signal)
      throw new Error('A record with that name already exists. Choose another name.')
    },
    // The reason already shows above the fields, so no toast repeats it.
    onError: fn(),
  },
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

/**
 * An edit flow opens on the step a person came to change. `initialStep` starts there, with the steps
 * before it done and, with `stepNavigation="visited"`, reachable. Back goes to Details, and the
 * rest of the flow carries on as usual.
 */
export const StartsOnAStep: Story = {
  args: {
    initialStep: 'owner',
    stepNavigation: 'visited',
    initialData: { name: 'Quarterly report', owner: 'Priya Raman' },
  },
}

/**
 * Buttons outside the wizard move it with a `ref`. `goTo` returns whether it moved, and
 * `onStepChange` tells the page which step is in view, for a link that opens it there again. The
 * first two come back to Review with `returnTo`.
 */
export const JumpFromOutside: Story = {
  // On the canvas, so the buttons plainly sit outside the wizard, not in its page band.
  parameters: { page: false },
  args: {
    stepNavigation: 'visited',
    initialData: { name: 'Quarterly report', owner: 'Priya Raman' },
  },
  render: (args) => <OutsideControls {...args} />,
}

function OutsideControls(args: StoryProps) {
  const wizard = useRef<WizardHandle>(null)
  const [step, setStep] = useState(args.initialStep ?? 'details')
  const jump = (id: string, comeBack = false) =>
    wizard.current?.goTo(id, comeBack ? { returnTo: 'review' } : undefined)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => jump('details', true)}>
          Edit details
        </Button>
        <Button size="sm" onClick={() => jump('owner', true)}>
          Edit owner
        </Button>
        <Button size="sm" onClick={() => jump('review')}>
          Go to review
        </Button>
        <p role="status" className="ml-2 text-ui-small text-ink-soft">
          In view: {step}
        </p>
      </div>
      <DraftWizard {...args} ref={wizard} onStepChange={setStep} />
    </div>
  )
}

/**
 * Each section on Review has an Edit button that goes to its step with `returnTo: 'review'`. Next
 * on that step reads "Back to Review" and returns there, so changing one answer is one trip, not a
 * walk through every step after it. Going back or picking a step ends it.
 */
export const EditASection: Story = {
  args: {
    initialStep: 'review',
    stepNavigation: 'visited',
    initialData: { name: 'Quarterly report', owner: 'Priya Raman' },
    steps: [
      steps[0],
      steps[1],
      {
        ...steps[2],
        render: ({ data, goTo }) => (
          <ReviewSections>
            <ReviewSection
              title="Details"
              editLabel="Edit details"
              onEdit={() => goTo('details', { returnTo: 'review' })}
              rows={[['Name', data.name.trim() || 'Not entered']]}
            />
            <ReviewSection
              title="Owner"
              editLabel="Edit owner"
              onEdit={() => goTo('owner', { returnTo: 'review' })}
              rows={[['Owner', data.owner.trim() || 'Not entered']]}
            />
          </ReviewSections>
        ),
      },
    ],
  },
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

/**
 * A step's `validate` can say which fields are wrong by throwing `WizardFieldErrors`. The step
 * marks each one with `Field`, `aria-invalid` and `FieldError`, and focus goes to the first.
 * Press Next with both fields empty, then type in one: the marks clear as the draft changes.
 */
export const FieldErrors: Story = {
  args: {
    // The bar above the fields already says it, so no toast repeats it.
    onError: fn(),
    steps: [
      {
        ...steps[0],
        render: (context) => (
          <div className="flex flex-col gap-5">
            {field('Name', 'name', 'Quarterly report')(context)}
            {field('Owner', 'owner', 'Priya Raman')(context)}
          </div>
        ),
        validate: ({ name, owner }) => {
          const fields: Record<string, string> = {}
          if (!name.trim()) fields.name = 'Enter a name.'
          if (!owner.trim()) fields.owner = 'Say who owns it.'
          if (Object.keys(fields).length > 0) throw new WizardFieldErrors(fields)
        },
      },
      steps[2],
    ],
  },
}

/**
 * The Owner step on a page of its own, with an email `pattern` that says why it is not met. Written once for the
 * stories that hold a step or send the person back to it.
 */
const emailOwner: WizardStep<Draft> = {
  ...steps[1],
  render: ({ data, setData }) => (
    <Field label="Owner" description="Their work email, so the record can reach them.">
      <TextInput
        value={data.owner}
        onChange={(event) => setData({ ...data, owner: event.target.value })}
        placeholder="priya@example.com"
        pattern={emailPattern}
        title={emailTitle}
      />
    </Field>
  ),
}

/**
 * A field with a `pattern` holds the step by itself, with no `validate` to write. Press Next
 * with the owner not yet an email address: the field marks itself, focus goes to it and the step
 * stays, and the field says what is wrong with it. Fix it and Next goes on. Enter in the field is
 * held the same way.
 */
export const PatternHoldsStep: Story = {
  args: {
    onError: fn(),
    initialData: { name: 'Quarterly report', owner: 'priya' },
    steps: [
      {
        ...steps[0],
        render: (context) => (
          <div className="flex flex-col gap-5">
            <Field label="Name">
              <TextInput
                value={context.data.name}
                onChange={(event) => context.setData({ ...context.data, name: event.target.value })}
                placeholder="Quarterly report"
              />
            </Field>
            {emailOwner.render(context)}
          </div>
        ),
      },
      steps[2],
    ],
  },
}

/**
 * A step left with a broken `pattern` is remembered. Press Next to reach Owner, where the email
 * is not one, press Back, then pick Review in the stepper: the wizard sends you back to Owner,
 * marks the field and says what is wrong, rather than carrying on. Fix it and Review opens.
 */
export const PatternKeptAcrossSteps: Story = {
  args: {
    onError: fn(),
    stepNavigation: 'any',
    initialData: { name: 'Quarterly report', owner: 'priya' },
    steps: [steps[0], emailOwner, steps[2]],
  },
}

/**
 * A field inside a closed section is not left unmarked out of sight. Press Next with the owner
 * not yet an email address: the section opens, the field marks itself and takes focus. A field
 * that is not drawn at all (`hidden`, `display: none`) is not asked, as nothing could be marked.
 */
export const PatternInClosedSection: Story = {
  args: {
    onError: fn(),
    initialData: { name: 'Quarterly report', owner: 'priya' },
    steps: [
      {
        ...steps[0],
        render: (context) => (
          <div className="flex flex-col gap-5">
            {steps[0].render(context)}
            <details className="rounded-control border border-line px-4 py-3">
              <summary className="cursor-pointer text-ui-small font-semibold text-ink">
                More options
              </summary>
              <div className="pt-4">{emailOwner.render(context)}</div>
            </details>
          </div>
        ),
      },
      steps[2],
    ],
  },
}

/** The wizard's own `validate` runs when the last step is finished, and says what is wrong in words. */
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
}: {
  initialData?: WorkspaceDraft
  taken?: boolean
}) {
  return (
    <Wizard<WorkspaceDraft, void>
      steps={useMemo(() => workspaceSteps(), [])}
      initialData={initialData}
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

const workspacePage = {
  title: 'Add workspace',
  description: 'Name it, connect its data, then choose templates.',
}

/**
 * Four steps with real content. Try pressing Next on each one empty to see the
 * checks: a required name, a connector that is not valid JSON, no template chosen.
 * The Data connectors step shows an empty page, and Templates warns, without
 * blocking, when one needs a connector that has not been added.
 */
export const Workspace: Story = {
  render: () => <WorkspaceWizard />,
  parameters: { page: workspacePage },
}

/**
 * Everything filled in, with every step open for picking, to read the Review. On a full-width
 * page the Basics step puts the name and the code name side by side with `WizardFields`, and the
 * description takes the whole row.
 */
export const WorkspaceFilled: Story = {
  render: () => <WorkspaceWizard initialData={filledWorkspace} />,
  parameters: { page: workspacePage },
}

/** The final button holds its place and spins while the workspace is created; everything else goes quiet. Here the save then fails. */
export const WorkspaceCodeTaken: Story = {
  render: () => <WorkspaceWizard initialData={filledWorkspace} taken />,
  parameters: { page: workspacePage },
}

/**
 * The same flow on a compact page (`width="compact"` on the `PageBand`). The title, the steps
 * and the card narrow together to about 900px, and the fields fall to one column.
 */
export const WorkspaceCompact: Story = {
  render: () => <WorkspaceWizard initialData={filledWorkspace} />,
  parameters: { page: { ...workspacePage, width: 'compact' } },
}
