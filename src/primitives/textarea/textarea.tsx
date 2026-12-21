import { useCharacterCount, useFieldControl } from '../field'
import type { TextareaProps } from './types'

/**
 * A multi-line text field. Inside a `Field` it takes its `id`, its invalid
 * state and its description from the field; with `showCount` the field draws
 * the counter beside its notes, and on its own the textarea draws it below.
 */
export function Textarea({
  className = '',
  rows = 4,
  showCount,
  countLabel,
  id,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...rest
}: TextareaProps) {
  const counting = useCharacterCount<HTMLTextAreaElement>({ ...rest, showCount, countLabel })
  const control = useFieldControl({
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    count: counting.count,
  })

  const textarea = (
    <textarea
      ref={ref}
      rows={rows}
      className={[
        'min-h-24 w-full resize-y rounded-control border border-line bg-panel-solid px-3 py-2',
        'text-ui-small leading-relaxed text-ink outline-none transition placeholder:text-ink-soft',
        'hover:border-ink-soft/40 focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent/20',
        'read-only:bg-tint/5 disabled:pointer-events-none disabled:resize-none disabled:opacity-40',
        'aria-invalid:border-danger aria-invalid:focus-visible:ring-3 aria-invalid:focus-visible:ring-danger/15',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
      id={control.id}
      aria-invalid={control['aria-invalid']}
      aria-describedby={control['aria-describedby']}
      onChange={counting.onChange}
    />
  )

  return control.counter ? (
    <span className="flex min-w-0 flex-col gap-1">
      {textarea}
      {control.counter}
    </span>
  ) : (
    textarea
  )
}
