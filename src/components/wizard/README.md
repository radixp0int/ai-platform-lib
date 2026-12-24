# Wizard

`Wizard` owns a shared draft, step navigation, and the validate/save lifecycle.
It is exported from `ai-platform-lib`. Each step describes its title, whether it
is skipped, and what to render. Give steps stable, unique IDs and keep at least
one step visible for every draft.

A step is plain React: `render` returns any nodes, so a step is built from the
library's own parts (`Field`, `TextInput`, `Select`, a table, your own components)
and nothing wizard-specific. The wizard supplies the draft (`data`, `setData`),
`goTo`, and the messages of any fields a check marked (`errors`).

```tsx
import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  PageBand,
  TextInput,
  Toaster,
  Wizard,
  WizardFieldErrors,
  WizardFields,
  type WizardStep,
} from 'ai-platform-lib'

type Draft = { name: string; owner: string }

// Your own piece: a labelled input that marks itself invalid. Any React node works in a step.
function TextField({
  id,
  label,
  value,
  error,
  onValueChange,
}: {
  id: string
  label: string
  value: string
  error?: string
  onValueChange: (value: string) => void
}) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <TextInput
        id={id}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

const steps: WizardStep<Draft>[] = [
  {
    id: 'details',
    title: 'Details',
    description: 'Name the record and say who looks after it.',
    summary: (draft) => draft.name.trim() || undefined,
    // Runs when Next is pressed. Name the fields that are wrong and the step marks them.
    validate: ({ name, owner }) => {
      const fields: Record<string, string> = {}
      if (!name.trim()) fields.name = 'Enter a name.'
      if (!owner.trim()) fields.owner = 'Say who owns it.'
      if (Object.keys(fields).length > 0) throw new WizardFieldErrors(fields)
    },
    render: ({ data, setData, errors }) => (
      <WizardFields>
        <TextField
          id="name"
          label="Name"
          value={data.name}
          error={errors.name}
          onValueChange={(name) => setData({ ...data, name })}
        />
        <TextField
          id="owner"
          label="Owner"
          value={data.owner}
          error={errors.owner}
          onValueChange={(owner) => setData({ ...data, owner })}
        />
      </WizardFields>
    ),
  },
  {
    id: 'review',
    title: 'Review',
    description: 'Check the details, then create the record.',
    render: ({ data, goTo }) => (
      <>
        <p>
          {data.name}, owned by {data.owner}
        </p>
        <Button onClick={() => goTo('details')}>Edit details</Button>
      </>
    ),
  },
]

const wizard = (
  <Wizard
    steps={steps}
    initialData={{ name: '', owner: '' }}
    onSubmit={(draft, signal) => api.createRecord(draft, { signal })}
    onSuccess={(record) => openRecord(record.id)}
    onCancel={goBack}
    submitLabel="Create record"
  />
)

// On a titled page, put it in the page's band: the steps go up into the band.
function AddRecordPage() {
  return (
    <>
      <PageBand title="Add record" description="Name the record, then check it.">
        {wizard}
      </PageBand>
      <Toaster />
    </>
  )
}

// Anywhere else, such as a dialog or a tab, use it as it is: it draws the same band
// across the top of its own card.
function AddRecordDialog() {
  return (
    <>
      {wizard}
      <Toaster />
    </>
  )
}
```

## Where it goes

The steps are always drawn as the same row of bars on navy. Where that band sits
depends on what the wizard is placed in:

| Placed in                                     | Written as                                    | The steps are                                                |
| --------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------ |
| A page with a title band (the usual page)     | `<PageBand title="…"><Wizard … /></PageBand>` | in the foot of the page's band; the card holds only the step |
| A dialog, a tab, or a page with no `PageBand` | `<Wizard … />` on its own                     | in a band of the same navy across the top of the card        |

Nothing else changes between the two, so a flow built for one moves to the other
without edits. On its own the wizard has no page title, so the page around it
supplies the `h1`. In a `PageBand` the band supplies it.

For edit, replace `initialData` with `loadData={(signal) => api.getRecord(id, { signal })}`
and use your update call in `onSubmit`. The wizard shows a loading state until
it has a draft, and offers a retry if loading fails. Use a different React
`key` to start a fresh flow when switching records. If your app already loaded
the record, you can pass it as `initialData`.

`goTo(id)` jumps directly to a visible step (see "Starting on a step, and moving it
from outside" for jumping from a page, and for coming back). Set `skip: (draft) => ...` on a step
to omit it from the stepper and from both Next and Back. Draft values survive
navigation, including values from skipped steps, so omit any irrelevant values
from the save payload. Step bodies render inside a form; custom navigation
buttons should have `type="button"` and step fields should use the shared draft.

## Layout

The wizard is one card: the stepper, the step, and a footer with the actions.
Place it on a page's canvas, or in a `PageBand` as the Add source page does.
The page owns the `h1`; the wizard heads each step with an `h2` and moves focus
to it when the step changes.

- `orientation="band"` (default) draws the steps as a row of bars on navy, with "Step n",
  the name, and what was chosen under each. Inside a `PageBand` they sit in the foot of
  the page's title band, so the card holds only the step and the page reads as one piece;
  the Add source page does this. With no `PageBand` around it, such as in a dialog, the
  wizard draws the same band across the top of its own card.
- `orientation="vertical"` runs the stepper down the side. It suits a short flow, and
  gives way to a strip of cells on a narrow screen.
- On a phone the band keeps its bars with one line, "Step 2 of 4 · Connect", under them.

In the band, a finished step is green, the step in view is white, and what is still
to come is a dim rule. If saving or a step's check fails, the step in view turns
red and says "Needs attention" under its name, until the draft changes or the
person moves on. The same red marks a failed step in the rail. The steps are drawn
while a draft loads too, so the band keeps its height. Every line of a step has a
fixed height, so the band does not grow when the first step finishes.

Each step opens with a header bar across the top of the card: its heading and
description, with "Step n of N" above them when the steps are in the `vertical` rail. The
fields follow, and the `note` sits under them behind a hairline. The `sidePanel`
prop moves the heading, description and `note` into a column beside the fields
instead, from `xl` (1280px) up; below that they stack as above. The column needs
the full page width, so leave it off on a compact page. The `vertical` stepper is
its own column and ignores it.

### Full width and compact

The wizard fills the column it is in, so its width is the page's. In a `PageBand`
the column is the usual 1180px (**full**), or about 900px with `width="compact"`
(**compact**), which narrows the title, the steps and the card together so they
share one edge. Use compact for a short form or flow; use full when steps carry
tables or fields that sit two to a row.

`WizardFields` lays a step's fields out to suit either. It is a grid of two columns
while the card has room for them and one when it does not, chosen from the card's
own width rather than the window's. Give a child that should take the whole row,
such as a description box, a table or a group of choice cards, `className="col-span-full"`.

```tsx
const basics: WizardStep<Draft> = {
  id: 'basics',
  title: 'Basics',
  render: ({ data, setData }) => (
    <WizardFields>
      <TextInput
        aria-label="Name"
        value={data.name}
        onChange={(event) => setData({ ...data, name: event.target.value })}
      />
      <TextInput
        aria-label="Code name"
        value={data.code}
        onChange={(event) => setData({ ...data, code: event.target.value })}
      />
      <Textarea
        aria-label="Description"
        className="col-span-full"
        value={data.description}
        onChange={(event) => setData({ ...data, description: event.target.value })}
      />
    </WizardFields>
  ),
}

<PageBand title="Add workspace" width="compact">
  <Wizard steps={[basics]} initialData={emptyDraft} onSubmit={save} />
</PageBand>
```

Give a step a `description` to say what it is for, and `summary: (draft) => string`
to show what was chosen under the step once it is finished. `note` shows a line
on every step, such as who can see what is entered.

## Moving between steps

Back returns to the previous step and only appears when there is one. Cancel is a
separate button, shown when `onCancel` is set. The stepper is a display by
default. Set `stepNavigation` to make its steps buttons:

- `"visited"` lets people go back to steps they have already reached, and forward
  again to one they left.
- `"any"` allows every visible step, for editing a record that is already complete.

Picking a step does not run a step's `validate`; the whole draft is validated when it
is submitted. A `pattern` is held differently: going back is free, but going on is not
(see "When something is missing" below).

## Starting on a step, and moving it from outside

An edit flow rarely starts at the beginning. Three props let a page choose where the
wizard opens, move it afterwards, and know where it is.

```tsx
const wizard = useRef<WizardHandle>(null)

// Opens on the contact step, with the steps before it done and, with
// `stepNavigation="visited"`, reachable. The draft is the record being edited.
<Wizard
  ref={wizard}
  steps={steps}
  initialData={record}
  initialStep="contact"
  stepNavigation="visited"
  onStepChange={(id) => setSearchParams({ step: id })}
  onSubmit={save}
/>

// From a button outside it: go to a step, and come back to the review after.
wizard.current?.goTo('billing', { returnTo: 'review' })
```

- `initialStep` starts on that step. An id that is not a step, or that the draft skips,
  starts on the first. It is read once: use a new `key` to start again, or the handle to
  move it. The steps before it count as passed, so they read as done and can be picked
  when `stepNavigation` allows, and Back goes to them.
- `ref` gives a `WizardHandle`: `goTo(id, options?)` and `step`, the id in view. It
  returns `true` when the wizard moved or was already there, and `false` for an id that
  is not a step, a step the draft skips, or while a check or save is running, so the page
  can tell. The handle is `null` while `loadData` is loading; pass `initialStep` for a
  link that should open on a step. `goTo` in a step's context is the same function.
- `onStepChange(id)` is called each time the step in view changes, however it got there,
  and not for the step it starts on. Put the id in the page's address to open the wizard
  there again with `initialStep`. `onSaveProgress` is told the step as well, as its third
  argument (`{ step }`), so a saved draft can be picked up on the step it was left on.
- `goTo(id, { returnTo: 'review' })` makes Next on the step jumped to go to `returnTo`,
  not to the step after, and read "Back to Review" (the words are `returnLabel`, which
  is given the step's title). That is how an Edit button on a Review returns in one
  press. The step's own `validate` still runs first. Going back or picking a step
  ends it, and a `returnTo` that is not a step further on is ignored. `ReviewSection`'s
  Edit is a good place: `onEdit={() => goTo('billing', { returnTo: 'review' })}`.

A jump from code is the developer's call, so it is not held by `stepNavigation`, and it is
not held by a field in the step it leaves that breaks its `pattern`. That step is
remembered, though: Next, the stepper and Finish send the person back to it, so a bad
value cannot be carried to the end by jumping. What a jump bypasses is the steps' own
`validate`, which only runs on Next. The final `validate` is the net for those: check the
whole draft there, so a flow that starts in the middle is as safe as one that starts at the
front.

If the step in view goes away under the person, because the draft now skips it or the
`steps` you pass changed, the wizard lands on the step that came after it (or the one
before, if none is left) and tells `onStepChange`. It does not return to the first step,
or jump back when the step does.

## Save progress

Pass `onSaveProgress(draft, signal)` to add a Save progress button. It keeps the
draft without validating it, so a person can leave and come back, and shows
"Progress saved" beside the button until the draft changes again. A rejection
shows its message, runs `onError(error, 'saveProgress')`, and leaves the draft as
it is. Restoring the draft is the host's job: pass it back as `initialData` or from
`loadData`. Change the wording with `saveProgressLabel` and `progressSavedMessage`.

## When something is missing

A step has three ways to speak up, depending on whether the person can go on:

| Situation                                  | Use                   | What shows                                                                   |
| ------------------------------------------ | --------------------- | ---------------------------------------------------------------------------- |
| Nothing is chosen, a field is wrong        | the step's `validate` | a red bar above the fields, the fields marked if named, and the step stays   |
| Worth knowing, but they can still continue | the step's `notices`  | an amber or blue bar above the fields, which can be closed; Next still works |
| There is nothing here yet                  | the step's own body   | an empty page with a way forward, such as Add connector                      |

- `validate(draft, signal)` runs when Next is pressed. Throw an `Error` whose
  message says what to fix ("Choose at least one template to continue."). It
  clears as soon as the draft changes. Going back and picking a step in the
  stepper do not run it, and the final `validate` still checks the whole draft,
  so a step jumped over is checked too.
- To mark the fields that are wrong, throw `new WizardFieldErrors({ name: 'Enter a
name.' })` instead. The keys are names you choose, and the step reads the messages
  from `errors` in its `render` and marks each field with `Field`'s `data-invalid`, the
  input's `aria-invalid`, and a `FieldError`. The bar above the fields still says
  something (pass a second argument to change "Fix what is marked below to continue."),
  and focus moves to the first field with `aria-invalid="true"`. The marks clear
  together as soon as the draft changes or the person leaves the step. Fields belong to
  the step in view, so use it in a step's own `validate`; the final `validate` is the
  safety net for steps jumped over, where nothing could be marked, so throw a plain
  `Error` from it.
- A `TextInput` or `Textarea` with a `pattern` holds the step by itself. When Next is
  pressed, or Finish on the last step, every such field is checked first: if any value
  does not match, the step stays, each field that is wrong marks itself, focus goes to
  the first, and the same red bar appears. The step's `validate` is not asked until every
  pattern is met, and the final `validate` is not asked either. The hold lifts as soon as
  the draft changes. Only the pattern is asked, so an empty value passes, even on a field
  that is also `required` or has a `type` of its own; check those in `validate`. The
  fields are marked, and each one in a `Field` says what is wrong with it: its `title`,
  written as the message, or a plain default. The bar above the fields says what to do.
  A field's own words from the step, through `Field`'s `error`, take the place of the
  pattern's. Save progress, going back and a jump from code skip the check.
- A step left with a broken `pattern` is remembered, because its field is gone once the
  step is. Going on past it, with Next, a pick in the stepper or Finish, sends the person
  back to the first such step and marks its fields, so a bad value cannot be carried to
  Finish by going back and picking a later step. Next and a pick in the stepper are held
  by a field in the step in view too; a jump from code is not, and only remembers the
  step it leaves. A step that was never in view has no field to ask, so a value that was
  already wrong when the draft loaded is for the final `validate`.
- A field that is not drawn (`hidden`, `display: none`) is not asked, because nothing could
  be marked and the person could not fix it. A field in a closed `<details>` is asked: the
  section opens, the field is marked and takes focus.
- `notices(draft)` returns `{ tone: 'info' | 'warning', title, body }` for the
  draft as it stands, so a notice appears and goes as the person edits. Use it
  for "Support desk reads from a REST API connector, and you have not added one".
  A notice is advice, so it has a close button. Once closed it stays closed while
  the same words show on that step, even after going on and coming back, and it
  shows again if its words change or the draft stops asking for it and later asks
  again. Give a notice `id` to keep it closed when its words change with the draft,
  and `dismissible: false` for one that must stay. Change the button's name with
  `dismissNoticeLabel`. An error from `validate` never has a close button.
- An empty page is the step's own markup. `StateMessage` from `DataTable` gives
  the icon, title, body and action; put it in a dashed frame.

The default error toast repeats a message that is already above the fields.
Pass `onError` (even a no-op) to turn it off.

## Validation and saving

The final action awaits `validate` before calling `onSubmit`. Return normally to
continue, or throw an `Error` with a message the user can act on. Validation and
save failures keep the current step and draft intact. They show inline and use
the app's `Toaster` by default. Supply `onError(error, phase)` to handle
notifications yourself. Loading, validation, saving and Save progress callbacks
receive an `AbortSignal` so ongoing work can be cancelled when the wizard is left.

While Next or the final button is working, that button shows a spinner and its
`submittingLabel` ("Saving…" by default, "Creating…" for a create flow), holds its
place and its colour, and ignores presses. Everything else goes quiet: Cancel,
Back, Save progress, the stepper and the fields are disabled until the work ends,
and on a failure they come back with the message above the fields. The busy
button is `aria-busy` and `aria-disabled` rather than `disabled`, so it keeps
focus. Save progress shows the same spinner while it keeps the draft.

## The Review step

`ReviewSections` and `ReviewSection` lay out a Review: one bordered card with a
section per step and an Edit button that calls `goTo` for that step, with
`returnTo` to come back to the Review in one press. Give a
section `rows` (label and value pairs) or any children, such as a list of
connectors where each opens to its configuration. Show a configuration without
its secrets; the example masks any key named like a token, secret, password or key.

Try **Components / Wizard** for each layout and state, **Workspace** for a four-step flow
with JSON connectors, a template table and a Review (`workspace.example.tsx`),
**Workspace full width** and **Workspace compact** for the same flow on each page width, or **Recipes / Ingestion /
Create Source** and **Edit Source** for the wizard in the app shell.
