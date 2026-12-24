import {
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Alert } from '../../primitives/alert'
import { Button } from '../../primitives/button'
import { patternMismatch } from '../../primitives/field'
import { navyFill, onNavy } from '../../lib/navy'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from '../../primitives/icons'
import { Stepper } from '../../primitives/stepper'
import { toast } from '../../primitives/toast'
import { LoadError } from '../load-error'
import { PageBandSteps } from '../page-header/band-steps'
import { WizardFieldErrors } from './field-errors'
import type {
  WizardErrorPhase,
  WizardGoToOptions,
  WizardNotice,
  WizardProps,
  WizardStepContext,
} from './types'

const errorMessages = {
  load: 'Could not load this wizard.',
  validate: 'Check your changes and try again.',
  submit: 'Could not save your changes.',
  saveProgress: 'Could not save your progress.',
} satisfies Record<WizardErrorPhase, string>

function errorMessage(error: unknown, phase: WizardErrorPhase) {
  return error instanceof Error && error.message.trim() ? error.message : errorMessages[phase]
}

/** Plain text of a notice's words, for knowing it again; anything else is left to its place. */
const plain = (node: ReactNode) =>
  typeof node === 'string' || typeof node === 'number' ? node : ''

/** Names a notice for the step it is on, so that closing it holds while its words do. */
function noticeKey(stepId: string, notice: WizardNotice, position: number) {
  const words = `${plain(notice.title)}\u0000${plain(notice.body)}`
  const name = notice.id ?? (words === '\u0000' ? `#${position}` : words)
  return `${stepId}\u0001${name}`
}

const noFields: Readonly<Record<string, string>> = {}

/**
 * Whether the person could be shown `field`. One that is not drawn (`hidden`, `display: none`)
 * cannot be marked or reached, so the gate does not ask it. One inside a closed `<details>` can be
 * reached by opening the section, which is done here, and undone if that does not bring the field
 * into view. A browser that cannot say what is drawn counts every field as drawn.
 */
function isReachable(field: HTMLElement) {
  const drawn = () => field.checkVisibility?.() ?? true
  if (drawn()) return true
  const closed: HTMLDetailsElement[] = []
  for (
    let section = field.closest('details');
    section;
    section = section.parentElement?.closest('details') ?? null
  ) {
    if (!section.open) closed.push(section)
  }
  if (closed.length === 0) return false
  for (const section of closed) section.open = true
  if (drawn()) return true
  for (const section of closed) section.open = false
  return false
}

/**
 * Which of `visible` is in view. The one the person is on, unless it has gone (the draft now skips
 * it, or the steps changed): then the next one that came after it, else the nearest one before.
 * `was` is the order the steps were last drawn in, which is how "after it" is known once it is gone.
 */
function stepInView(
  visible: readonly { id: string }[],
  id: string | undefined,
  was: readonly string[],
) {
  const found = visible.findIndex((item) => item.id === id)
  if (found >= 0 || id === undefined) return Math.max(found, 0)
  const at = was.indexOf(id)
  const around = at < 0 ? [] : [...was.slice(at + 1), ...was.slice(0, at).reverse()]
  for (const candidate of around) {
    const index = visible.findIndex((item) => item.id === candidate)
    if (index >= 0) return index
  }
  return 0
}

function reportError(
  error: unknown,
  phase: WizardErrorPhase,
  onError?: WizardProps<unknown, unknown>['onError'],
) {
  if (onError) onError(error, phase)
  else if (phase !== 'load') toast.error(errorMessage(error, phase))
}

/** The card every state of the wizard sits in, the same lifted surface the pages' cards use. */
const surface =
  'overflow-hidden rounded-dialog border border-line bg-panel-solid shadow-md shadow-(color:--shadow-soft)'

/**
 * Where the step's heading and `note` sit. Stacked, the heading and description are a
 * header bar across the top of the card, the fields follow, and the note sits under them
 * behind a hairline. With `sidePanel` the heading and note are a column beside the fields
 * from `xl`, and stack as above below that; the wrapper dissolves so one set of elements
 * serves both. Written out whole so Tailwind sees it.
 */
const panel = {
  stacked: {
    grid: '',
    column: 'contents',
    intro: 'border-b border-line bg-tint/3 px-8 py-5 max-sm:px-4',
    aside: 'order-2 mx-8 mb-6 max-w-4xl border-t border-line pt-4 max-sm:mx-4',
    fields: 'order-1',
    fieldsWithNote: 'pb-6',
  },
  beside: {
    grid: 'xl:grid-cols-[18rem_minmax(0,1fr)]',
    column:
      'max-xl:contents xl:flex xl:flex-col xl:gap-6 xl:border-r xl:border-line xl:px-8 xl:py-8',
    intro:
      'max-xl:border-b max-xl:border-line max-xl:bg-tint/3 max-xl:px-8 max-xl:py-5 max-sm:px-4 xl:p-0',
    aside:
      'max-xl:order-2 max-xl:mx-8 max-xl:mb-6 max-xl:max-w-4xl max-xl:border-t max-xl:border-line max-xl:pt-4 max-sm:mx-4 xl:mt-auto',
    fields: 'max-xl:order-1',
    fieldsWithNote: 'max-xl:pb-6',
  },
}

/**
 * Where the steps are drawn: in the foot of the page's title band when the wizard sits in a
 * `PageBand`, otherwise in a band of the same navy across the top of the card. The bars look the
 * same in both, so a wizard in a dialog reads like one on a page.
 */
function StepsBand({ slot, children }: { slot: HTMLElement | null; children: ReactNode }) {
  return slot ? (
    createPortal(children, slot)
  ) : (
    <div className={`${navyFill} ${onNavy} px-8 pt-6 pb-3 max-sm:px-4 dark:border-b`}>
      {children}
    </div>
  )
}

type LoadState<Data> =
  { status: 'ready'; data: Data } | { status: 'loading' } | { status: 'error'; message: string }

/** A form in steps with validation, a review and a single submit. Holds the draft; you supply the
 * steps and `onSubmit`. */
export function Wizard<Data, Result>(props: WizardProps<Data, Result>) {
  const { initialData, loadData, onError, onCancel, className = '' } = props
  const [load, setLoad] = useState<LoadState<Data>>(() =>
    loadData ? { status: 'loading' } : { status: 'ready', data: initialData },
  )
  const [attempt, setAttempt] = useState(0)
  const startLoad = useEffectEvent(async (signal: AbortSignal) => {
    if (!loadData) return
    try {
      const data = await loadData(signal)
      if (!signal.aborted) setLoad({ status: 'ready', data })
    } catch (error) {
      if (signal.aborted) return
      setLoad({ status: 'error', message: errorMessage(error, 'load') })
      reportError(error, 'load', onError)
    }
  })

  useEffect(() => {
    const controller = new AbortController()
    void startLoad(controller.signal)
    return () => controller.abort()
  }, [attempt])

  const bandSteps = useContext(PageBandSteps)
  if (load.status === 'ready') return <WizardForm {...props} initialData={load.data} />

  return (
    <div className={`${surface} flex min-h-80 flex-col ${className}`}>
      {/* The steps are drawn while the draft loads too, so the band keeps its height and the card stays put. */}
      {props.orientation !== 'vertical' && (
        <StepsBand slot={bandSteps}>
          <Stepper orientation="band" steps={props.steps.map((step) => step.title)} current={-1} />
        </StepsBand>
      )}
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        {load.status === 'loading' ? (
          <p role="status" className="text-body text-ink-soft">
            Loading…
          </p>
        ) : (
          <div role="alert">
            <LoadError
              title="Could not load"
              onRetry={() => {
                setLoad({ status: 'loading' })
                setAttempt((count) => count + 1)
              }}
            >
              {load.message}
            </LoadError>
          </div>
        )}
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
      </div>
    </div>
  )
}

function WizardForm<Data, Result>({
  steps,
  initialData,
  orientation = 'band',
  sidePanel = false,
  stepNavigation = 'none',
  initialStep,
  ref,
  note,
  validate,
  onSubmit,
  onSuccess,
  onSaveProgress,
  onStepChange,
  onError,
  onCancel,
  submitLabel = 'Finish',
  returnLabel = (title: string) => `Back to ${title}`,
  submittingLabel = 'Saving…',
  successMessage = 'Changes saved.',
  dismissNoticeLabel = 'Dismiss notice',
  saveProgressLabel = 'Save progress',
  progressSavedMessage = 'Progress saved',
  className = '',
}: Omit<WizardProps<Data, Result>, 'loadData' | 'initialData'> & { initialData: Data }) {
  const [data, setData] = useState(() => initialData)
  // The wizard starts on `initialStep` when the draft shows it, and counts the steps before it as
  // passed: they are done, and the stepper can go back to them.
  const [begin] = useState(() => {
    const shown = steps.filter((item) => !item.skip?.(initialData))
    const at = shown.findIndex((item) => item.id === initialStep)
    return {
      id: at < 0 ? undefined : shown[at].id,
      before: shown.slice(0, Math.max(at, 0)).map((item) => item.id),
    }
  })
  const [stepId, setStepId] = useState(begin.id)
  const [visited, setVisited] = useState<readonly string[]>(begin.before)
  /** After a jump with `returnTo`: Next on step `on` goes to step `to` instead of the one after it. */
  const [comeback, setComeback] = useState<{ on: string; to: string } | null>(null)
  const [status, setStatus] = useState<'idle' | 'validating' | 'saving' | 'success'>('idle')
  const [progress, setProgress] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState(noFields)
  const [closed, setClosed] = useState<readonly string[]>([])
  const errorId = useId()
  const bandSteps = useContext(PageBandSteps)
  const form = useRef<HTMLFormElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const focusStep = useRef(false)
  const operation = useRef<AbortController | null>(null)
  /** Steps the person left while a field in them broke its `pattern`: that field is gone once the step is. */
  const unsettled = useRef(new Set<string>())
  /** Set when the person is sent back to one of those steps, so its fields are marked once it is in view. */
  const sentBack = useRef(false)
  /** The ids of the visible steps as last drawn, to know where a step that has gone used to sit. */
  const drawn = useRef<readonly string[]>([])

  const visibleSteps = steps.filter((step) => !step.skip?.(data))
  const index = stepInView(visibleSteps, stepId, drawn.current)
  const step = visibleSteps[index]
  const previous = visibleSteps[index - 1]
  const home =
    comeback?.on === step?.id ? visibleSteps.find((item) => item.id === comeback?.to) : undefined
  // Where Next goes: back to the step a jump came from, if that is further on, else the one after.
  const returning = home !== undefined && visibleSteps.indexOf(home) > index
  const next = returning ? home : visibleSteps[index + 1]
  const notices = (step?.notices?.(data) ?? []).map((notice, position) => ({
    notice,
    key: noticeKey(step.id, notice, position),
  }))
  const asking = notices.map(({ key }) => key).join('\u0002')
  const pending = status === 'validating' || status === 'saving' || progress === 'saving'
  const disabled = pending || status === 'success'

  useEffect(() => {
    if (focusStep.current) {
      heading.current?.focus()
      focusStep.current = false
    }
  }, [step?.id])

  useEffect(() => () => operation.current?.abort(), [])

  // A step the person is sent back to marks its broken fields as it comes into view.
  const markReturned = useEffectEvent(() => {
    if (!sentBack.current) return
    sentBack.current = false
    holdsStep()
  })
  useEffect(() => {
    markReturned()
  }, [step?.id])

  // The order the steps are drawn in, kept to know where a step that goes away used to sit.
  const order = visibleSteps.map((item) => item.id).join('\u0002')
  useEffect(() => {
    drawn.current = order.split('\u0002')
  }, [order])

  // The step in view is the one the person is on unless it has gone, and then the state is brought
  // to the step shown, so it does not return when the step does. Focus follows only if it was lost
  // with the step, so a change from outside does not pull it away from where it is.
  const landed = step?.id
  useEffect(() => {
    if (stepId === undefined || landed === undefined || landed === stepId) return
    setStepId(landed)
    const active = document.activeElement
    if (!active || active === document.body || form.current?.contains(active)) {
      heading.current?.focus()
    }
  }, [stepId, landed])

  const announce = useEffectEvent((id: string) => onStepChange?.(id))
  const announced = useRef(landed)
  useEffect(() => {
    if (landed === undefined || announced.current === landed) return
    announced.current = landed
    announce(landed)
  }, [landed])

  // A failed check that marked fields takes the person to the first one.
  useEffect(() => {
    if (fieldErrors === noFields) return
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [fieldErrors])

  // A closed notice the step no longer asks for is forgotten, so it shows again if it is asked for later.
  useEffect(() => {
    if (!step) return
    const prefix = `${step.id}\u0001`
    const live = new Set(asking.split('\u0002'))
    setClosed((keys) => {
      const kept = keys.filter((key) => !key.startsWith(prefix) || live.has(key))
      return kept.length === keys.length ? keys : kept
    })
  }, [step, asking])

  if (!step) throw new Error('Wizard requires at least one visible step.')

  // A step is finished once the draft has moved past it, and can be picked once it has been in view.
  const seen = new Set([...visited, step.id])
  const furthest = Math.max(
    ...visibleSteps.flatMap((item, position) => (seen.has(item.id) ? [position] : [])),
  )
  const canPick = (position: number) =>
    stepNavigation === 'any' ||
    (stepNavigation === 'visited' && seen.has(visibleSteps[position].id))

  /** The message above the fields and the marks on them go together. */
  const clearErrors = () => {
    setError(undefined)
    setFieldErrors(noFields)
  }

  /**
   * A way back for a jump: Next on `on` goes to `to`. Whether it does is decided where Next is
   * drawn (`returning`), which wants `to` to be a step further on; one that is not is ignored there,
   * and Next goes to the step after, as it does for any step.
   */
  const comebackFor = (on: string, to: string | undefined) => (to === undefined ? null : { on, to })

  /**
   * Changes the step. The step being left is remembered if a field in it breaks its pattern.
   * `sentBack` says the person is being sent to such a step, which marks its fields as it opens.
   */
  function move(
    id: string,
    { sentBack: back = false, returnTo }: { sentBack?: boolean; returnTo?: string } = {},
  ) {
    focusStep.current = true
    clearErrors()
    settle()
    sentBack.current = back
    setComeback(comebackFor(id, returnTo))
    setVisited((ids) => (ids.includes(step.id) ? ids : [...ids, step.id]))
    setStepId(id)
  }

  /**
   * A jump from code: to any step the draft shows, from outside the wizard or from a step's own
   * button. It is not held by a broken pattern in the step it leaves, which is remembered as going
   * back is, so Next, Finish and the stepper still send the person back to it. Says whether the
   * wizard moved, or was already there; a check or save in progress, and an unknown or skipped id,
   * leave it where it is.
   */
  const goTo = (id: string, options?: WizardGoToOptions) => {
    if (disabled || operation.current) return false
    const target = visibleSteps.findIndex((item) => item.id === id)
    if (target < 0) return false
    if (target === index) setComeback(comebackFor(id, options?.returnTo))
    else move(id, { returnTo: options?.returnTo })
    return true
  }

  // Keep the published handle stable until the step changes, while its action
  // always reads the latest draft, visible steps and pending state.
  const latestGoTo = useRef(goTo)
  latestGoTo.current = goTo
  useImperativeHandle(
    ref,
    () => ({ step: step?.id, goTo: (id, options) => latestGoTo.current(id, options) }),
    [step?.id],
  )

  /** Picking a step in the stepper. Going on is held, as Next is; going back is not. */
  const pick = (id: string) => {
    if (disabled || operation.current || id === step.id) return
    const target = visibleSteps.findIndex((item) => item.id === id)
    if (target > index && (holdsStep() || sendBack(target))) return
    move(id)
  }

  const context: WizardStepContext<Data> = {
    data,
    setData: (update) => {
      if (disabled || operation.current) return
      clearErrors()
      setProgress('idle')
      setData(update)
    },
    goTo,
    errors: fieldErrors,
  }

  /** Starts one of the wizard's async actions. Only one runs at a time, and leaving the wizard cancels it. */
  function start() {
    if (disabled || operation.current) return
    const controller = new AbortController()
    operation.current = controller
    clearErrors()
    return controller
  }

  function fail(error: unknown, phase: WizardErrorPhase) {
    setError(errorMessage(error, phase))
    setFieldErrors(error instanceof WizardFieldErrors ? error.fields : noFields)
    reportError(error, phase, onError)
  }

  /** The fields in view that can be edited and break their own `pattern`. */
  function brokenFields() {
    const fields = form.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'input[pattern], textarea[pattern]',
    )
    return [...(fields ?? [])].filter(
      (field) =>
        field.willValidate &&
        patternMismatch(field, field.getAttribute('pattern') ?? '') &&
        isReachable(field),
    )
  }

  /**
   * Whether a field in the step breaks its own `pattern`, which holds the step before its
   * `validate` is asked: the form is `noValidate`, so nothing else would stop it. Only the pattern
   * is asked, so a held field is always one that marks itself; a field that cannot be edited, or
   * that is not drawn, is not asked, and one in a closed `<details>` opens it. Every broken field
   * is told, not just the first, so each one hears an `invalid` event and marks itself, and focus
   * goes to the first marked.
   */
  function holdsStep() {
    if (disabled || operation.current) return false
    const broken = brokenFields()
    if (broken.length === 0) return false
    for (const field of broken) field.checkValidity()
    fail(new WizardFieldErrors({}), 'validate')
    return true
  }

  /** Remembers whether the step in view is being left with a field that breaks its pattern. */
  function settle() {
    if (brokenFields().length > 0) unsettled.current.add(step.id)
    else unsettled.current.delete(step.id)
  }

  /**
   * Once the step is gone so is its field, so a step left with a broken pattern is remembered, and
   * going on past it sends the person back to the first such step, which marks its fields.
   * `before` is the position being moved to; the step in view is not asked, `holdsStep` has it.
   * `returnTo` keeps a way back that the person was on, so fixing the step returns to where they were.
   */
  function sendBack(before: number, returnTo?: string) {
    const behind = visibleSteps
      .slice(0, before)
      .find((item) => item.id !== step.id && unsettled.current.has(item.id))
    if (!behind) return false
    move(behind.id, { sentBack: true, returnTo })
    return true
  }

  async function submit() {
    if (holdsStep() || sendBack(visibleSteps.length)) return
    const controller = start()
    if (!controller) return
    let phase: WizardErrorPhase = 'validate'
    let result: Result
    try {
      if (validate) {
        setStatus('validating')
        await validate(data, controller.signal)
        if (controller.signal.aborted) return
      }
      phase = 'submit'
      setStatus('saving')
      result = await onSubmit(data, controller.signal)
    } catch (error) {
      if (controller.signal.aborted) return
      setStatus('idle')
      fail(error, phase)
      return
    } finally {
      operation.current = null
    }
    if (controller.signal.aborted) return
    setStatus('success')
    onSuccess?.(result)
  }

  /**
   * Next goes on to `to` (the step after, or the one a jump came from). Going on is held, as picking
   * a step is: the step's own check runs first, and only a pass moves the wizard, past any step left
   * with a broken pattern, which the person is sent back to.
   */
  async function advance(to: string) {
    if (holdsStep()) return
    if (!step.validate) return proceed(to)
    const controller = start()
    if (!controller) return
    setStatus('validating')
    try {
      await step.validate(data, controller.signal)
      if (controller.signal.aborted) return
    } catch (error) {
      if (controller.signal.aborted) return
      fail(error, 'validate')
      return
    } finally {
      operation.current = null
      setStatus('idle')
    }
    proceed(to)
  }

  function proceed(to: string) {
    const target = visibleSteps.findIndex((item) => item.id === to)
    if (!sendBack(target, returning ? to : undefined)) move(to)
  }

  async function saveProgress() {
    const controller = start()
    if (!controller || !onSaveProgress) return
    setProgress('saving')
    try {
      await onSaveProgress(data, controller.signal, { step: step.id })
    } catch (error) {
      if (controller.signal.aborted) return
      setProgress('idle')
      fail(error, 'saveProgress')
      return
    } finally {
      operation.current = null
    }
    if (!controller.signal.aborted) setProgress('saved')
  }

  const rail = orientation === 'vertical'
  const side = sidePanel ? panel.beside : panel.stacked
  const stepper = (
    <Stepper
      steps={visibleSteps.map((item, position) => ({
        label: item.title,
        summary: item.summary?.(data),
        complete: position !== index && seen.has(item.id) && position < furthest,
        // The step in view reads red while its error is showing, so a failed submit marks Review.
        error: position === index && Boolean(error),
      }))}
      current={index}
      orientation={rail ? 'vertical' : 'band'}
      onSelect={
        stepNavigation === 'none' ? undefined : (position) => pick(visibleSteps[position].id)
      }
      canSelect={(position) => position !== index && canPick(position) && !disabled}
    />
  )
  const intro = (
    <div className="flex flex-col gap-2">
      {rail && (
        <p className="text-xs font-extrabold tracking-wider text-brand-fg uppercase">
          Step {index + 1} of {visibleSteps.length}
        </p>
      )}
      <h2
        ref={heading}
        tabIndex={-1}
        className="text-display-xs leading-tight font-normal tracking-tight text-ink-strong"
      >
        {step.title}
      </h2>
      {step.description && (
        <p className="text-body leading-relaxed text-ink-soft">{step.description}</p>
      )}
    </div>
  )
  const aside = note && <p className="text-xs leading-relaxed text-ink-soft">{note}</p>
  const progressText =
    progress === 'saving' ? 'Saving progress…' : progress === 'saved' ? progressSavedMessage : ''
  const statusText =
    status === 'success'
      ? successMessage
      : status === 'validating'
        ? 'Validating…'
        : status === 'saving'
          ? 'Saving…'
          : progressText

  return (
    <form
      ref={form}
      noValidate
      className={`${surface} ${className}`}
      onSubmit={(event) => {
        event.preventDefault()
        if (next) void advance(next.id)
        else void submit()
      }}
    >
      {!rail && <StepsBand slot={bandSteps}>{stepper}</StepsBand>}

      <div className={`grid min-h-80 ${rail ? 'lg:grid-cols-[15rem_minmax(0,1fr)]' : side.grid}`}>
        {/* The left column is the intro with the note at its foot (from xl, see `panel`), or the
            rail from lg. Otherwise the wrapper dissolves and the grid stacks: heading, fields, note. */}
        {rail ? (
          <div className="max-lg:contents lg:flex lg:flex-col lg:border-r lg:border-line lg:bg-tint/3">
            <div className="flex flex-col gap-8 border-b border-line bg-tint/3 px-8 py-7 max-sm:px-4 lg:border-b-0 lg:bg-transparent lg:px-6">
              {stepper}
            </div>
            {aside && (
              <div className="px-8 pb-8 max-sm:px-4 max-lg:order-2 lg:mt-auto lg:px-6 lg:pb-7">
                {aside}
              </div>
            )}
          </div>
        ) : (
          <div className={side.column}>
            <div className={side.intro}>{intro}</div>
            {aside && <div className={side.aside}>{aside}</div>}
          </div>
        )}

        <div className={`flex min-w-0 flex-col ${rail ? 'max-lg:order-1' : side.fields}`}>
          {rail && <div className="border-b border-line px-8 py-7 max-sm:px-4">{intro}</div>}
          {/* The container lets `WizardFields` pick one column or two from the card's own width. */}
          <div
            className={`@container flex flex-1 flex-col gap-5 px-8 py-8 max-sm:px-4 ${rail ? '' : aside ? side.fieldsWithNote : ''}`}
          >
            {error && (
              <Alert id={errorId} tone="danger" variant="bar" title={error} className="max-w-4xl" />
            )}
            {notices.map(({ notice, key }) =>
              notice.dismissible !== false && closed.includes(key) ? null : (
                <Alert
                  key={key}
                  tone={notice.tone ?? 'info'}
                  variant="bar"
                  title={notice.title}
                  className="max-w-4xl"
                  onDismiss={
                    notice.dismissible === false
                      ? undefined
                      : () => {
                          setClosed((keys) => [...keys, key])
                          // The button is gone once it is pressed, so focus goes to the step's heading.
                          heading.current?.focus()
                        }
                  }
                  dismissLabel={dismissNoticeLabel}
                >
                  {notice.body}
                </Alert>
              ),
            )}
            <fieldset
              key={step.id}
              disabled={disabled}
              aria-busy={pending || undefined}
              className="max-w-4xl min-w-0"
            >
              {step.render(context)}
            </fieldset>
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-line bg-tint/3 px-8 py-4 max-sm:px-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2 max-sm:order-2 max-sm:w-full">
          {status !== 'success' && onCancel && (
            <Button
              variant="ghost"
              size="lg"
              // -ml-5 takes back the button's padding, so its words line up with the card's edge.
              className="-ml-5"
              onClick={onCancel}
              disabled={pending}
            >
              Cancel
            </Button>
          )}
          {status !== 'success' && onSaveProgress && (
            <Button
              size="lg"
              loading={progress === 'saving'}
              disabled={disabled && progress !== 'saving'}
              onClick={() => void saveProgress()}
            >
              {progress === 'saving' ? 'Saving…' : saveProgressLabel}
            </Button>
          )}
          <p
            role="status"
            className={
              status === 'success' || progress === 'saved'
                ? 'flex items-center gap-1.5 pl-1 text-body text-ink'
                : 'sr-only'
            }
          >
            {(status === 'success' || progress === 'saved') && (
              <CheckIcon width={16} height={16} strokeWidth={2.4} className="text-success" />
            )}
            {statusText}
          </p>
        </div>
        {status !== 'success' && (
          <div className="ml-auto flex items-center gap-2 max-sm:order-1 max-sm:w-full max-sm:*:flex-1">
            {previous && (
              <Button size="lg" onClick={() => goTo(previous.id)} disabled={pending}>
                <ChevronLeftIcon width={16} height={16} />
                Back
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              // Busy, the button holds its place and its colour; the rest go quiet around it.
              loading={status === 'validating' || status === 'saving'}
              disabled={progress === 'saving'}
              aria-describedby={error ? errorId : undefined}
            >
              {status === 'validating'
                ? 'Validating…'
                : status === 'saving'
                  ? submittingLabel
                  : next
                    ? returning
                      ? returnLabel(next.title)
                      : 'Next'
                    : submitLabel}
              {next && !returning && status === 'idle' && (
                <ChevronRightIcon width={16} height={16} strokeWidth={2} />
              )}
            </Button>
          </div>
        )}
      </footer>
    </form>
  )
}
