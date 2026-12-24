import type { ReactNode, Ref, SetStateAction } from 'react'

export type WizardStepContext<Data> = {
  data: Data
  /** Update the shared draft. Updates are ignored while validation or saving is in progress. */
  setData: (update: SetStateAction<Data>) => void
  /**
   * Jump to a visible step by id, from a button in a step or from outside the wizard (see
   * `WizardHandle`). Says whether the wizard moved, or was already there: an unknown or skipped
   * id, and a check or save in progress, leave it where it is and say `false`. A jump is not held
   * by a field in the step it leaves that breaks its `pattern`; Next and the stepper are.
   */
  goTo: (stepId: string, options?: WizardGoToOptions) => boolean
  /**
   * The messages of the fields a failed check marked, keyed by the names the check gave
   * (see `WizardFieldErrors`). Empty until a check fails, and again as soon as the draft changes.
   */
  errors: Readonly<Record<string, string>>
}

export type WizardGoToOptions = {
  /**
   * The id of a later step to come back to. Next on the step jumped to goes there, not to the step
   * after, and reads `returnLabel` ("Back to Review"), so editing one section and returning is one
   * press. Ignored if that step is not further on. Going back, or picking a step, ends it.
   */
  returnTo?: string
}

/** What a page holds, with a `ref`, to move the wizard from outside it. */
export type WizardHandle = {
  /** The id of the step in view. */
  readonly step: string
  /** Same as `goTo` in a step: says whether the wizard moved. */
  goTo: (stepId: string, options?: WizardGoToOptions) => boolean
}

/** Where the draft stands when Save progress keeps it, so it can be picked up on the same step. */
export type WizardProgress = {
  /** The id of the step in view. Pass it back as `initialStep` to resume there. */
  step: string
}

/** A message a step shows above its fields. It informs and never blocks; a blocking one is `validate`. */
export type WizardNotice = {
  tone?: 'info' | 'warning'
  title: ReactNode
  body?: ReactNode
  /**
   * Whether the notice has a close button. It does by default, as advice a person
   * may read and set aside. Once closed it stays closed while the same words are
   * showing on that step, and shows again if its words change or the draft stops
   * asking for it and later asks again. Set `false` for a notice that must stay.
   */
  dismissible?: boolean
  /**
   * A stable name for the notice, so that closing it holds when its words change
   * with the draft. Without one a notice is known by its words, or by its place in
   * the list when they are not plain text.
   */
  id?: string
}

export type WizardStep<Data> = {
  id: string
  /** Names the step in the stepper and heads it. */
  title: string
  /** A line under the heading that says what the step is for. */
  description?: ReactNode
  /** A line under this step in the stepper once it is finished, such as what was chosen. */
  summary?: (data: Data) => string | undefined
  /** Omit this step from the stepper and navigation while this returns true. */
  skip?: (data: Data) => boolean
  /**
   * Messages to show above the fields for the draft as it stands now, such as a
   * warning that nothing is chosen yet. They never block Next. Return an empty
   * list for none.
   */
  notices?: (data: Data) => readonly WizardNotice[]
  /**
   * Runs when Next is pressed, before the wizard moves on. Throw or reject with an
   * Error whose message says what to fix: it shows above the fields and the step
   * stays. Going back, and picking a step in the stepper, never run it; the final
   * `validate` still checks the whole draft.
   *
   * A `TextInput` or `Textarea` in the step with a `pattern` its value does not match holds the
   * step before this runs: the field marks itself (and a `Field` around it says what is wrong,
   * with the control's `title`) and takes focus, and this is not asked. The
   * same holds Finish on the last step, and picking a later step in the stepper from this one.
   * Save progress, going back and a jump with `goTo` skip it, but a step left with a pattern
   * broken is remembered: going on past it sends the person back, with its fields marked. A
   * field that is not drawn is not asked, and one in a closed `<details>` opens it.
   */
  validate?: (data: Data, signal: AbortSignal) => void | Promise<void>
  render: (context: WizardStepContext<Data>) => ReactNode
}

export type WizardErrorPhase = 'load' | 'validate' | 'submit' | 'saveProgress'

/** Which steps the stepper lets people pick. `none` leaves it as a display. */
export type WizardStepNavigation = 'none' | 'visited' | 'any'

export type WizardProps<Data, Result = void> = {
  /** Unique step ids, in order. At least one step must always be visible. */
  steps: readonly WizardStep<Data>[]
  /**
   * `band` (the default) draws the steps as a row of progress bars on navy: in the
   * foot of the page's title band when the wizard sits inside a `PageBand`, and in a
   * band of its own across the top of the card anywhere else. `vertical` puts the
   * stepper down the side of the card, which suits short flows.
   */
  orientation?: 'band' | 'vertical'
  /**
   * Whether the step's heading, description and `note` sit in a column beside the
   * fields, from `xl` (1280px) up. By default they stack at every width: the heading
   * and description are a header bar across the top of the card, and the note sits
   * under the fields. The column needs the full page width, so leave it off in a
   * `compact` `PageBand`. The `vertical` stepper is its own column and ignores this.
   */
  sidePanel?: boolean
  /**
   * Whether the stepper's steps can be picked. `visited` allows the steps already
   * reached, `any` every visible step. Picking does not run a step's `validate`; the
   * whole draft is validated when it is submitted. A broken `pattern` still holds going
   * on: see the step's `validate`.
   */
  stepNavigation?: WizardStepNavigation
  /**
   * The id of the step to start on, such as the section a person came to edit. The steps before it
   * count as passed: they read as done, and `stepNavigation="visited"` can go back to them. The
   * draft is not checked for them; a step never shown has no fields to ask, so the final `validate`
   * covers what they hold. An unknown id, or one the draft skips, starts on the first step. Read
   * once: use a `ref` to move the wizard afterwards, or a new `key` to start again.
   */
  initialStep?: string
  /**
   * Moves the wizard from outside it. `ref.current.goTo('contact')` jumps to a step, as a button
   * in a step can with `goTo`, and `ref.current.step` is the step in view. It is `null` while
   * `loadData` is loading.
   */
  ref?: Ref<WizardHandle>
  /**
   * Called with the id of the step in view each time it changes, by Next, Back, the stepper,
   * `goTo`, or a step going away under the person. Not called for the step it starts on. Keep the
   * id in the page's address to open the wizard on it again with `initialStep`.
   */
  onStepChange?: (stepId: string) => void
  /** The Next button's words on a step that returns to the one a jump came from. */
  returnLabel?: (stepTitle: string) => string
  /** Shown beside the step on every step, such as who can see what is entered. */
  note?: ReactNode
  /** Throw or reject with an Error to show its message and prevent submission. */
  validate?: (data: Data, signal: AbortSignal) => void | Promise<void>
  /** Called after validation passes. A rejection leaves the draft and step intact. */
  onSubmit: (data: Data, signal: AbortSignal) => Result | Promise<Result>
  /** Called with the save result, for example to leave the wizard. */
  onSuccess?: (result: Result) => void
  /**
   * Adds a Save progress button that keeps the draft without validating it, so it
   * can be picked up later. A rejection shows its message and leaves the draft as it is.
   */
  onSaveProgress?: (
    data: Data,
    signal: AbortSignal,
    progress: WizardProgress,
  ) => void | Promise<void>
  /** Handles any failure. Overrides the default validation and save error toast. */
  onError?: (error: unknown, phase: WizardErrorPhase) => void
  /** Given, a Cancel button shows and calls this. */
  onCancel?: () => void
  /** Words on the final button. */
  submitLabel?: string
  /** The final button's words while the draft is validated and saved. */
  submittingLabel?: string
  /** Said once submitted. Defaults to "Changes saved." */
  successMessage?: string
  /** Names the close button on a notice. */
  dismissNoticeLabel?: string
  /** Words on the save-progress button. Defaults to "Save progress". */
  saveProgressLabel?: string
  /** Said once progress is saved. Defaults to "Progress saved". */
  progressSavedMessage?: string
  className?: string
} & (
  | {
      /** A new draft or an existing draft the caller already loaded. */
      initialData: Data
      /** Not with `initialData`: the draft is already here. */
      loadData?: never
    }
  | {
      /** Load the draft on entry. Remount with a new key to load another record. */
      loadData: (signal: AbortSignal) => Data | Promise<Data>
      /** Not with `loadData`. */
      initialData?: never
    }
)
