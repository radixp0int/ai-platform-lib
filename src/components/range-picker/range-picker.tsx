import { useState } from 'react'
import { Button } from '../../primitives/button'
import { DateField, DateRangeField, type DateRange } from '../../primitives/date-field'
import { Popover } from '../../primitives/popover'
import { SegmentedControl } from '../../primitives/segmented-control'
import type { PickedRange, RangePickerLabels, RangePickerProps } from './types'

const LABELS: RangePickerLabels = {
  custom: 'Custom range',
  title: 'Custom range',
  popover: 'Custom date range',
  dates: 'Dates',
  from: 'From',
  to: 'To',
  apply: 'Apply',
  cancel: 'Cancel',
  missing: 'Pick both dates.',
  reversed: 'The first date has to come before the second.',
}

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

const between = ({ from, to }: PickedRange) => `${shortDate(from)} – ${shortDate(to)}`

/**
 * Preset date ranges with a custom one picked in a popover under the control.
 * A custom range is only reported once it is whole, in order and inside `min`
 * and `max`.
 */
export function RangePicker({
  label,
  options,
  value,
  onValueChange,
  range,
  onRangeChange,
  min,
  max,
  fields = 'range',
  validate,
  formatRange = between,
  hint,
  tone,
  width = 340,
  className,
  labels,
}: RangePickerProps) {
  const text = { ...LABELS, ...labels }
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DateRange>(range)
  const [error, setError] = useState('')
  const pair = fields === 'pair'
  const change = (next: DateRange) => {
    setDraft(next)
    setError('')
  }

  const apply = () => {
    const { from, to } = draft
    if (!from || !to) return setError(text.missing)
    const problem =
      validate?.({ from, to }) ??
      (from > to
        ? text.reversed
        : (min && from < min) || (max && to > max)
          ? `Pick dates from ${min ? shortDate(min) : 'the start'} to ${max ? shortDate(max) : 'the end'}.`
          : undefined)
    if (problem) return setError(problem)
    setOpen(false)
    onRangeChange({ from, to })
  }

  return (
    <div ref={setAnchor}>
      <SegmentedControl
        label={label}
        tone={tone}
        value={value}
        className={className}
        options={[
          ...options,
          { value: 'custom', label: value === 'custom' ? formatRange(range) : text.custom },
        ]}
        onValueChange={(next) => {
          if (next === 'custom') {
            setDraft(range)
            setError('')
            setOpen(true)
          } else {
            setOpen(false)
            onValueChange(next)
          }
        }}
      />
      <Popover
        anchor={anchor}
        open={open}
        onOpenChange={setOpen}
        label={text.popover}
        width={width}
        align="end"
      >
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-extrabold text-ink-strong">{text.title}</span>
            {hint != null && <span className="text-xs text-ink-soft">{hint}</span>}
          </div>
          {pair ? (
            <div className="grid grid-cols-2 gap-2.5">
              <DateField
                label={text.from}
                showLabel
                value={draft.from}
                min={min}
                max={max}
                onValueChange={(from) => change({ ...draft, from })}
              />
              <DateField
                label={text.to}
                showLabel
                value={draft.to}
                min={min}
                max={max}
                onValueChange={(to) => change({ ...draft, to })}
              />
            </div>
          ) : (
            <DateRangeField
              label={text.dates}
              value={draft}
              min={min}
              max={max}
              error={error || undefined}
              onValueChange={change}
            />
          )}
          {pair && error && (
            <p role="alert" className="text-xs font-bold text-danger-fg">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              size={pair ? 'sm' : undefined}
              variant={pair ? undefined : 'ghost'}
              onClick={() => setOpen(false)}
            >
              {text.cancel}
            </Button>
            <Button size={pair ? 'sm' : undefined} variant="primary" onClick={apply}>
              {text.apply}
            </Button>
          </div>
        </div>
      </Popover>
    </div>
  )
}
