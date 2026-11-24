// The catalog's input entries, kept apart from catalog.tsx so that file
// exports only data and fast refresh keeps working.

import { useId } from 'react'
import { Checkbox } from '../../../primitives/checkbox'
import { DateField } from '../../../primitives/date-field'
import { Field, FieldLabel } from '../../../primitives/field'
import { RadioGroup, RadioGroupItem } from '../../../primitives/radio-group'
import { TextInput } from '../../../primitives/text-input'
import { Textarea } from '../../../primitives/textarea'
import type { CatalogEntryProps } from './types'

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))

export function TextFieldEntry(p: CatalogEntryProps) {
  const id = useId()
  const { component: c } = p
  const value = str(p.read(c.value))
  const common = {
    id,
    value,
    placeholder: str(c.placeholder) || undefined,
    disabled: p.locked,
  }
  return (
    <Field>
      <FieldLabel htmlFor={id}>{str(p.read(c.label))}</FieldLabel>
      {c.variant === 'longText' ? (
        <Textarea {...common} rows={2} onChange={(e) => p.write(c.value, e.target.value)} />
      ) : (
        <TextInput
          {...common}
          // A2UI's number variant: a decimal keypad on touch, but kept as text
          // so a typed "1,100,000" is not rejected mid-edit.
          {...(c.variant === 'number' ? { inputMode: 'decimal' as const } : {})}
          onChange={(e) => p.write(c.value, e.target.value)}
        />
      )}
    </Field>
  )
}

type Option = { label: string; value: string; description?: string }

export function ChoicePickerEntry(p: CatalogEntryProps) {
  const name = useId()
  const { component: c } = p
  const multiple = c.variant === 'multipleSelection'
  const current = p.read(c.value)
  const selected = new Set(Array.isArray(current) ? current.map(String) : [str(current)])
  const options = (Array.isArray(c.options) ? c.options : []) as Option[]
  const toggle = (value: string) => {
    if (!multiple) return p.write(c.value, value)
    const next = new Set(selected)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    p.write(c.value, [...next].filter(Boolean))
  }
  const legend = (
    <legend className="mb-2 text-sm font-semibold text-ink">{str(p.read(c.label))}</legend>
  )
  const describe = (o: Option) =>
    o.description ? <span className="block text-xs text-ink-soft">{o.description}</span> : null

  // One answer: a radio group, which reads as a question in a chat form. The
  // picture-style ChoiceCard is too heavy for a line of options.
  if (!multiple) {
    return (
      <fieldset className="m-0 min-w-0 border-0 p-0" disabled={p.locked}>
        {legend}
        <RadioGroup
          name={name}
          value={str(current)}
          onValueChange={toggle}
          disabled={p.locked}
          className="flex flex-col gap-2.5"
        >
          {options.map((o) => (
            <div key={o.value} className="flex items-start gap-2.5">
              <RadioGroupItem id={`${name}-${o.value}`} value={o.value} className="mt-0.5" />
              <FieldLabel htmlFor={`${name}-${o.value}`} className="font-normal">
                <span className="block font-semibold">{o.label}</span>
                {describe(o)}
              </FieldLabel>
            </div>
          ))}
        </RadioGroup>
      </fieldset>
    )
  }

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" disabled={p.locked}>
      {legend}
      <div className="flex flex-col gap-2.5">
        {options.map((o) => (
          <Checkbox
            key={o.value}
            checked={selected.has(o.value)}
            onChange={() => toggle(o.value)}
            label={
              <>
                <span className="block font-semibold">{o.label}</span>
                {describe(o)}
              </>
            }
          />
        ))}
      </div>
    </fieldset>
  )
}

/**
 * A2UI DateTimeInput, date only: the library has no time picker yet, so a
 * component asking for time alone draws nothing. The value is an ISO date
 * (YYYY-MM-DD) in the data model.
 */
export function DateTimeInputEntry(p: CatalogEntryProps) {
  const id = useId()
  const { component: c } = p
  if (c.enableDate === false) return null
  const value = str(p.read(c.value))
  return (
    <DateField
      id={id}
      label={str(p.read(c.label)) || 'Date'}
      showLabel
      value={value || null}
      min={str(p.read(c.min)) || undefined}
      max={str(p.read(c.max)) || undefined}
      disabled={p.locked}
      onChange={(next) => p.write(c.value, next)}
    />
  )
}
