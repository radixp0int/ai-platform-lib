import { useId } from 'react'
import { focusBoxInput } from '../../lib/focusBoxInput'
import { useCharacterCount, useFieldControl, usePattern } from '../field'
import { CheckIcon, XIcon } from '../icons'
import { IconButton } from '../icon-button'
import type { TextInputProps, TextInputSize } from './types'

const boxes: Record<TextInputSize, string> = {
  sm: 'h-8 gap-1.5 px-2.5 text-ui-compact',
  md: 'h-9 gap-2 px-3 text-ui-small',
  lg: 'h-11 gap-2 px-3 text-sm',
}

/**
 * A text field and the things that sit beside it.
 *
 * `prefix` exists because the table's search field is not just a field — it
 * carries the active filters as chips, inside the same border, so that one
 * control reads as one idea. Keeping that in the primitive means the table
 * does not have to rebuild the box to add them.
 *
 * The shell carries the border and the focus-within ring; the `<input>` itself
 * is borderless and transparent. That is what lets prefix, clear and suffix
 * sit inside the same outline without any of them being inside the input's own
 * padding box. A press anywhere in the shell that is not a button or a link
 * still puts focus in the input (`focusBoxInput`), so the field is as big to
 * click as it looks.
 *
 * Inside a `Field` it takes its `id`, its invalid state and its description
 * from the field, and with `showCount` the field draws the counter beside its
 * notes. On its own it draws the counter under itself.
 *
 * A `pattern` the value does not match marks the field invalid once the person
 * has left it, and a `Wizard` will not move on from a step while it is unmet.
 * Inside a `Field` the field also says why, with the `title` as the message.
 */
export function TextInput({
  size = 'md',
  focusRing = 'outer',
  icon,
  onClear,
  clearLabel,
  prefix,
  suffix,
  validationState,
  validationMessage,
  validationIcon,
  showCount,
  countLabel,
  className = '',
  id,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...rest
}: TextInputProps) {
  const validationMessageId = useId()
  const counting = useCharacterCount<HTMLInputElement>({ ...rest, showCount, countLabel })
  const pattern = usePattern<HTMLInputElement>({ ...rest, ref, onChange: counting.onChange })
  const control = useFieldControl({
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid ?? (pattern.invalid ? true : undefined),
    count: counting.count,
    // Said once, by the field, only when this control is the one marking itself.
    problem: ariaInvalid === undefined ? pattern.message : null,
  })
  const hasValue = rest.value != null && String(rest.value).length > 0
  const invalid = control['aria-invalid'] === true || control['aria-invalid'] === 'true'
  // Invalid wins if consumers briefly provide both states during async validation.
  const valid = validationState === 'valid' && !invalid
  const describedBy = [control['aria-describedby'], valid ? validationMessageId : undefined]
    .filter(Boolean)
    .join(' ')

  const box = (
    <span
      onMouseDown={focusBoxInput}
      className={[
        'inline-flex min-w-0 cursor-text items-center rounded-control border bg-panel-solid transition',
        invalid
          ? 'border-danger focus-within:ring-3 focus-within:ring-danger/15'
          : valid
            ? 'border-success hover:border-success focus-within:border-success focus-within:ring-3 focus-within:ring-success/15'
            : 'border-line hover:border-ink-soft/40 focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/20',
        focusRing === 'inset'
          ? 'focus-within:inset-ring-3 focus-within:inset-ring-(--focus-ring) focus-within:ring-0'
          : '',
        rest.disabled ? 'pointer-events-none opacity-40' : '',
        rest.readOnly ? 'bg-tint/5' : '',
        boxes[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {icon && (
        <span className="inline-grid shrink-0 place-items-center text-ink-soft">{icon}</span>
      )}
      {prefix}
      <input
        ref={pattern.ref}
        className="min-w-0 grow self-stretch bg-transparent text-ink outline-none placeholder:text-ink-soft"
        {...rest}
        id={control.id}
        aria-invalid={control['aria-invalid']}
        aria-describedby={describedBy || undefined}
        onChange={pattern.onChange}
        onBlur={pattern.onBlur}
        onInvalid={pattern.onInvalid}
      />
      {onClear && hasValue && (
        <IconButton
          size="sm"
          shape="rounded"
          onClick={onClear}
          disabled={rest.disabled || rest.readOnly}
          aria-label={clearLabel}
          title={clearLabel}
        >
          <XIcon width={11} height={11} />
        </IconButton>
      )}
      {valid && validationIcon !== false && (
        <span
          className="inline-grid shrink-0 place-items-center text-success-fg"
          aria-hidden="true"
        >
          {validationIcon ?? <CheckIcon width={14} height={14} />}
        </span>
      )}
      {suffix}
      {valid && (
        <span id={validationMessageId} role="status" className="sr-only">
          {validationMessage}
        </span>
      )}
    </span>
  )

  return control.counter ? (
    <span className="flex min-w-0 flex-col gap-1">
      {box}
      {control.counter}
    </span>
  ) : (
    box
  )
}
