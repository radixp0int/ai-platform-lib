import { useCallback, useContext, useId, useLayoutEffect, useMemo, useState } from 'react'
import { InfoTip } from '../info-label'
import { CharacterCount } from './character-count'
import { FieldContext } from './context'
import type { FieldContextValue, FieldCountInfo } from './context'
import type {
  FieldDescriptionProps,
  FieldErrorProps,
  FieldGroupProps,
  FieldLabelProps,
  FieldLegendProps,
  FieldProps,
  FieldSetProps,
} from './types'

const join = (...parts: Array<string | undefined>) => parts.filter(Boolean).join(' ')

const sameCount = (a: FieldCountInfo | null, b: FieldCountInfo | null) =>
  a === b || (!!a && !!b && a.length === b.length && a.max === b.max && a.label === b.label)

/**
 * A control with its label, notes and counter.
 *
 * Give it `label`, `description`, `error`, `optional` or `info` and put one
 * control inside; the label, the notes and the control are wired to each other
 * with no `id`, `htmlFor` or `aria-describedby` to write. Or compose
 * `FieldLabel`, `FieldDescription` and `FieldError` yourself for a layout of
 * your own: they find each other the same way.
 *
 * One control per field. Related controls, such as a group of radios, go in a
 * `FieldSet` with a `FieldLegend`.
 *
 * When the control marks itself invalid for a reason of its own, such as a
 * `pattern` its value does not match, the field draws what it says as the error.
 * An `error` of yours, or a `FieldError` you composed, takes its place.
 */
export function Field({
  className = '',
  label,
  description,
  error,
  optional,
  info,
  children,
  ref,
  ...rest
}: FieldProps) {
  const auto = useId()
  const [ownId, setOwnId] = useState<string | null>(null)
  const [parts, setParts] = useState<FieldContextValue['parts']>({})
  const [count, setCount] = useState<FieldCountInfo | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  // The page has an error note of its own on screen: the `error` prop, or a `FieldError`.
  const [pageError, setPageError] = useState(false)
  const problemId = `${auto}-problem`
  // What the control says about its own value is drawn only when the page says nothing.
  const shownProblem = !pageError && !error ? problem : null
  // A note that says what is wrong marks the field, however it got there.
  const invalid =
    rest['data-invalid'] === true || Boolean(error) || Boolean(parts.error) || Boolean(shownProblem)

  const registerPart = useCallback<FieldContextValue['registerPart']>(
    (part, id) => {
      const page = part === 'error' && id !== problemId
      if (page) setPageError(true)
      setParts((current) => ({ ...current, [part]: id }))
      return () => {
        if (page) setPageError(false)
        setParts((current) => {
          if (current[part] !== id) return current
          const next = { ...current }
          delete next[part]
          return next
        })
      }
    },
    [problemId],
  )
  const keepCount = useCallback(
    (next: FieldCountInfo | null) =>
      setCount((current) => (sameCount(current, next) ? current : next)),
    [],
  )

  const context = useMemo<FieldContextValue>(
    () => ({
      controlId: ownId ?? `${auto}-control`,
      setControlId: setOwnId,
      invalid,
      descriptionId: `${auto}-description`,
      errorId: `${auto}-error`,
      countId: `${auto}-count`,
      parts,
      registerPart,
      count,
      setCount: keepCount,
      setProblem,
    }),
    [auto, ownId, invalid, parts, registerPart, count, keepCount],
  )

  return (
    <FieldContext value={context}>
      <div
        ref={ref}
        role="group"
        className={join(
          'group/field flex min-w-0 flex-col gap-1.5',
          'data-[disabled=true]:opacity-60',
          className,
        )}
        {...rest}
        data-invalid={invalid || undefined}
      >
        {label != null && (
          <div className="flex flex-wrap items-center gap-x-1.5">
            <FieldLabel>{label}</FieldLabel>
            {optional && (
              <span className="text-xs text-ink-soft">
                {optional === true ? 'Optional' : optional}
              </span>
            )}
            {info && (
              <InfoTip
                name={typeof label === 'string' ? label.toLowerCase() : 'this field'}
                info={info}
              />
            )}
          </div>
        )}
        {children}
        {(description || error || shownProblem || count) && (
          <div className="flex items-start gap-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              {description && <FieldDescription>{description}</FieldDescription>}
              {error && <FieldError>{error}</FieldError>}
              {shownProblem && <FieldError id={problemId}>{shownProblem}</FieldError>}
            </div>
            {count && (
              <CharacterCount
                id={context.countId}
                length={count.length}
                max={count.max}
                label={count.label}
              />
            )}
          </div>
        )}
      </div>
    </FieldContext>
  )
}

/**
 * A note registers with its field so the control can list it in
 * `aria-describedby`, and answers to the id the field made for it unless it is
 * given one.
 */
function useNoteId(part: 'description' | 'error', own: string | undefined) {
  const field = useContext(FieldContext)
  const id = own ?? (part === 'description' ? field?.descriptionId : field?.errorId)
  const register = field?.registerPart
  useLayoutEffect(() => (register && id ? register(part, id) : undefined), [register, part, id])
  return id
}

/** The label of a `Field` composed by hand. It points at the field's control by itself. */
export function FieldLabel({ className = '', htmlFor, ...rest }: FieldLabelProps) {
  const field = useContext(FieldContext)
  return (
    <label
      htmlFor={htmlFor ?? field?.controlId}
      className={join(
        'w-fit text-ui-xs font-bold text-ink-strong',
        'group-data-[invalid=true]/field:text-danger-fg',
        'group-data-[disabled=true]/field:cursor-not-allowed',
        className,
      )}
      {...rest}
    />
  )
}

/** Help under a control, read with it. */
export function FieldDescription({ className = '', id, ...rest }: FieldDescriptionProps) {
  return (
    <p
      id={useNoteId('description', id)}
      className={join('text-xs leading-relaxed text-ink-soft', className)}
      {...rest}
    />
  )
}

/** What is wrong with a control, announced when it appears. */
export function FieldError({ className = '', id, ...rest }: FieldErrorProps) {
  return (
    <p
      id={useNoteId('error', id)}
      role="alert"
      aria-live="polite"
      className={join('text-xs font-medium leading-relaxed text-danger-fg', className)}
      {...rest}
    />
  )
}

/** A column of fields with the spacing of a form. */
export function FieldGroup({ className = '', ...rest }: FieldGroupProps) {
  return <div className={join('flex min-w-0 flex-col gap-5', className)} {...rest} />
}

/** A native `fieldset` for controls that answer one question; disabling it disables them all. */
export function FieldSet({ className = '', ...rest }: FieldSetProps) {
  return (
    <fieldset
      className={join(
        'group/fieldset flex min-w-0 flex-col gap-3 border-0 p-0',
        'disabled:opacity-60',
        className,
      )}
      {...rest}
    />
  )
}

/** The name of a `FieldSet`. */
export function FieldLegend({ className = '', ...rest }: FieldLegendProps) {
  return (
    <legend
      className={join('mb-1 text-ui-sm font-extrabold text-ink-strong', className)}
      {...rest}
    />
  )
}
