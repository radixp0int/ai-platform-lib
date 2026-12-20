# Wizard

`Wizard` owns a shared draft, step navigation, and the validate/save lifecycle.
It is exported from `ai-platform-lib`. Each step describes its title, whether it
is skipped, and what to render. Give steps stable, unique IDs and keep at least
one step visible for every draft.

```tsx
import { Button, TextInput, Toaster, Wizard, type WizardStep } from 'ai-platform-lib'

type Draft = { name: string }

const steps: WizardStep<Draft>[] = [
  {
    id: 'details',
    title: 'Details',
    render: ({ data, setData }) => (
      <label>
        Name
        <TextInput value={data.name} onChange={(event) => setData({ name: event.target.value })} />
      </label>
    ),
  },
  {
    id: 'review',
    title: 'Review',
    render: ({ data, goTo }) => (
      <>
        <p>{data.name}</p>
        <Button onClick={() => goTo('details')}>Edit name</Button>
      </>
    ),
  },
]

function CreateRecord() {
  return (
    <>
      <Wizard
        steps={steps}
        initialData={{ name: '' }}
        validate={(draft) => {
          if (!draft.name.trim()) throw new Error('Enter a name.')
        }}
        onSubmit={(draft, signal) => api.createRecord(draft, { signal })}
        onSuccess={(record) => openRecord(record.id)}
        submitLabel="Create record"
      />
      <Toaster />
    </>
  )
}
```

For edit, replace `initialData` with `loadData={(signal) => api.getRecord(id, { signal })}`
and use your update call in `onSubmit`. The wizard shows a loading state until
it has a draft, and offers a retry if loading fails. Use a different React
`key` to start a fresh flow when switching records. If your app already loaded
the record, you can pass it as `initialData`.

`goTo(id)` jumps directly to a visible step. Set `skip: (draft) => ...` on a step
to omit it from the stepper and from both Next and Back. Draft values survive
navigation, including values from skipped steps, so omit any irrelevant values
from the save payload. Step bodies render inside a form; custom navigation
buttons should have `type="button"` and step fields should use the shared draft.

## Layout

The wizard is one card: the stepper, the step, and a footer with the actions.
Place it on a page's canvas, or in a `PageBand` as the Add source page does.
The page owns the `h1`; the wizard heads each step with an `h2` and moves focus
to it when the step changes.

- `orientation="horizontal"` (default) runs the stepper across the top of the card
  as a strip of equal cells, with the step's heading and description in a bar under
  it. Use it for flows of three to six steps.
- `orientation="vertical"` runs the stepper down the side. It suits a short flow,
  and gives way to the strip on a narrow screen.
- `orientation="band"` carries the steps in the page's title band instead, as a row
  of bars with "Step n", the name, and what was chosen under each. The card then
  holds only the step, so the page reads as one piece. The wizard must sit inside a
  `PageBand`; anywhere else it falls back to the strip. The Add source page uses it.
- On a phone the strip keeps only the current step's label, so four steps still fit,
  and the band keeps its bars with one line, "Step 2 of 4 · Connect", under them.

In the band, a finished step is green, the step in view is white, and what is still
to come is a dim rule. If saving or a step's check fails, the step in view turns
red and says "Needs attention" under its name, until the draft changes or the
person moves on. The same red marks a failed step in the strip and the rail. The
steps are drawn while a draft loads too, so the band keeps its height.

Each step opens with a header bar across the top of the card: its heading and
description, with "Step n of N" above them when the steps are not in the band. The
fields follow, and the `note` sits under them behind a hairline. The `sidePanel`
prop moves the heading, description and `note` into a column beside the fields
instead, from `xl` (1280px) up; below that they stack as above. The column needs
the full page width, so leave it off on a compact page. The `vertical` stepper is
its own column and ignores it. The strip's cells keep one height whether or not a
step has a summary, so the card does not grow when the first step finishes.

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
  <Wizard steps={[basics]} orientation="band" initialData={emptyDraft} onSubmit={save} />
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

Picking a step never validates. The whole draft is validated when it is submitted.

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
| Nothing is chosen, a field is wrong        | the step's `validate` | a red bar above the fields, and the step stays                               |
| Worth knowing, but they can still continue | the step's `notices`  | an amber or blue bar above the fields, which can be closed; Next still works |
| There is nothing here yet                  | the step's own body   | an empty page with a way forward, such as Add connector                      |

- `validate(draft, signal)` runs when Next is pressed. Throw an `Error` whose
  message says what to fix ("Choose at least one template to continue."). It
  clears as soon as the draft changes. Going back and picking a step in the
  stepper do not run it, and the final `validate` still checks the whole draft,
  so a step jumped over is checked too.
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
section per step and an Edit button that calls `goTo` for that step. Give a
section `rows` (label and value pairs) or any children, such as a list of
connectors where each opens to its configuration. Show a configuration without
its secrets; the example masks any key named like a token, secret, password or key.

Try **Components / Wizard** for each layout and state, **Workspace** for a four-step flow
with JSON connectors, a template table and a Review (`workspace.example.tsx`),
**Workspace full width** and **Workspace compact** for the same flow on each page width, or **Recipes / Ingestion /
Create Source** and **Edit Source** for the wizard in the app shell.
