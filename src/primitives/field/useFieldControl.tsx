import { useContext, useId, useLayoutEffect } from 'react'
import type { AriaAttributes } from 'react'
import { CharacterCount } from './character-count'
import { FieldContext } from './context'
import type { FieldCountInfo } from './context'

export type FieldControlInput = {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
  /** The control's limit and how much is used, for a counter. Null for none. */
  count?: FieldCountInfo | null
  /**
   * What is wrong with the control's own value, such as an unmet pattern, for the
   * `Field` to draw as its error. Null or left out while the value is fine. Pass
   * it only when the control is showing itself invalid for that reason.
   */
  problem?: string | null
}

/**
 * What a form control takes from the `Field` around it.
 *
 * Every control that a `Field` can label calls this with its own `id`,
 * `aria-describedby` and `aria-invalid`, and uses what comes back in their
 * place. Inside a `Field` the id is the one the label points at, the invalid
 * mark follows the field's error, and the description, error and counter are
 * listed in `aria-describedby`. Outside one it hands back what it was given,
 * and draws the counter itself. A prop passed explicitly always wins.
 *
 * `counter` is for the control to render where it wants it. It is null inside a
 * `Field`, which draws the counter beside its notes. A `problem` goes the same
 * way: inside a `Field` it is drawn as the error, unless the page gave one.
 */
export function useFieldControl({
  id,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  count,
  problem,
}: FieldControlInput) {
  const field = useContext(FieldContext)
  const ownCountId = useId()
  const setControlId = field?.setControlId
  const setCount = field?.setCount
  const setProblem = field?.setProblem
  const length = count?.length
  const max = count?.max
  const label = count?.label

  useLayoutEffect(() => {
    if (!setControlId || !id) return
    setControlId(id)
    return () => setControlId(null)
  }, [id, setControlId])

  useLayoutEffect(() => {
    if (!setCount) return
    setCount(length === undefined || max === undefined ? null : { length, max, label })
  }, [setCount, length, max, label])
  useLayoutEffect(() => () => setCount?.(null), [setCount])
  useLayoutEffect(() => {
    setProblem?.(problem ?? null)
  }, [setProblem, problem])
  useLayoutEffect(() => () => setProblem?.(null), [setProblem])

  const described = [
    describedBy,
    field?.parts.description,
    field?.parts.error,
    field ? (field.count ? field.countId : undefined) : count ? ownCountId : undefined,
  ]
    .filter(Boolean)
    .join(' ')

  return {
    id: id ?? field?.controlId,
    'aria-invalid': ariaInvalid ?? (field?.invalid ? true : undefined),
    'aria-describedby': described || undefined,
    counter:
      !field && count ? (
        <CharacterCount id={ownCountId} length={count.length} max={count.max} label={count.label} />
      ) : null,
  }
}
