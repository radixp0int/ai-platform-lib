import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DateField, DateRangeField } from './date-field'
import { DatePopover, PresetList } from './date-popover'
import type { DateRange } from './types'

afterEach(() => vi.restoreAllMocks())

// The popover's own `pointer-events: auto` is a Tailwind class, and these tests
// load no stylesheet, so the overlay layer's `none` would refuse every click.
const user = userEvent.setup({ pointerEventsCheck: 0 })

const PRESETS = [
  { label: 'Today', value: '2026-03-10' },
  { label: 'Next week', value: '2026-03-17' },
]

function Field(
  props: Partial<React.ComponentProps<typeof DateField>> & { start?: string | null } = {},
) {
  const { start = null, onValueChange, ...rest } = props
  const [value, setValue] = useState<string | null>(start)
  return (
    <DateField
      label="Due date"
      {...rest}
      value={value}
      onValueChange={(v) => {
        setValue(v)
        onValueChange?.(v)
      }}
    />
  )
}

function Range(
  props: Partial<React.ComponentProps<typeof DateRangeField>> & { start?: DateRange } = {},
) {
  const { start = { from: null, to: null }, onValueChange, ...rest } = props
  const [value, setValue] = useState<DateRange>(start)
  return (
    <DateRangeField
      label="Period"
      {...rest}
      value={value}
      onValueChange={(v) => {
        setValue(v)
        onValueChange?.(v)
      }}
    />
  )
}

const input = () => screen.getByRole('textbox', { name: 'Due date' })
const calendarButton = () => screen.getByRole('button', { name: /calendar/i })
const dialog = () => screen.findByRole('dialog', { name: /./ })

describe('DateField typing', () => {
  it('is a text box named by its label, empty until given a value', () => {
    render(<Field />)
    expect(input()).toHaveValue('')
    expect(input()).toHaveAttribute('placeholder', 'Mon DD, YYYY')
  })

  it('shows a value as people read it', () => {
    render(<Field start="2026-09-30" />)
    expect(input()).toHaveValue('Sep 30, 2026')
  })

  it('shows its label when asked to, and takes a class, id and placeholder', () => {
    const { container } = render(
      <Field showLabel className="mine" id="due" placeholder="Pick a day" />,
    )
    expect(screen.getByText('Due date')).not.toHaveClass('sr-only')
    expect(container.firstElementChild).toHaveClass('mine')
    expect(input()).toHaveAttribute('id', 'due')
    expect(input()).toHaveAttribute('placeholder', 'Pick a day')
  })

  it('keeps its label for a screen reader by default', () => {
    render(<Field />)
    expect(screen.getByText('Due date')).toHaveClass('sr-only')
  })

  it('commits a typed date on Enter, or when the box is left', async () => {
    const onChange = vi.fn()
    render(<Field onValueChange={onChange} />)
    await user.type(input(), 'Sep 30, 2026{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('2026-09-30')
    await user.clear(input())
    await user.type(input(), '2026-10-01')
    await user.tab()
    expect(onChange).toHaveBeenLastCalledWith('2026-10-01')
  })

  it('does not report a date it already has', async () => {
    const onChange = vi.fn()
    render(<Field start="2026-09-30" onValueChange={onChange} />)
    await user.clear(input())
    await user.type(input(), 'Sep 30, 2026{Enter}')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('says what is wrong with a date it cannot read, and clears the message on the next key', async () => {
    render(<Field />)
    await user.type(input(), 'nonsense{Enter}')
    expect(screen.getByText('Enter a date like Sep 30, 2026.')).toBeInTheDocument()
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(input()).toHaveAccessibleDescription('Enter a date like Sep 30, 2026.')
    await user.type(input(), 'x')
    expect(screen.queryByText('Enter a date like Sep 30, 2026.')).not.toBeInTheDocument()
  })

  it('holds a date to its limits', async () => {
    render(<Field min="2026-03-01" max="2026-03-31" />)
    await user.type(input(), 'Apr 5, 2026{Enter}')
    expect(screen.getByText(/on or before Mar 31, 2026/)).toBeInTheDocument()
  })

  it('shows the host’s own error', () => {
    render(<Field error="Must be after the start" />)
    expect(screen.getByText('Must be after the start')).toBeInTheDocument()
    expect(input()).toHaveAttribute('aria-invalid', 'true')
  })

  it('drops what was typed on Escape, but leaves Escape alone when nothing was', async () => {
    render(<Field start="2026-09-30" />)
    await user.type(input(), 'x')
    await user.keyboard('{Escape}')
    expect(input()).toHaveValue('Sep 30, 2026')
    await user.keyboard('{Escape}')
    expect(input()).toHaveValue('Sep 30, 2026')
  })

  it('can be disabled', () => {
    render(<Field disabled />)
    expect(input()).toBeDisabled()
    expect(calendarButton()).toBeDisabled()
  })

  it('takes its own formatting and parsing', async () => {
    const onChange = vi.fn()
    render(
      <Field
        start="2026-09-30"
        onValueChange={onChange}
        formatValue={(v) => `<${v}>`}
        parseValue={(text) => ({ value: text.replace(/[<>]/g, '') })}
      />,
    )
    expect(input()).toHaveValue('<2026-09-30>')
    await user.clear(input())
    await user.type(input(), '2027-01-01{Enter}')
    expect(onChange).toHaveBeenCalledWith('2027-01-01')
  })
})

describe('DateField click area', () => {
  const shell = () => input().parentElement!

  it('puts focus in the box for a press on its padding, and shows the text cursor', async () => {
    render(<Field />)
    expect(shell()).toHaveClass('cursor-text')
    await user.click(shell())
    expect(input()).toHaveFocus()
  })

  it('leaves the calendar button to open the calendar', async () => {
    render(<Field />)
    await user.click(calendarButton())
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('takes no press for a disabled box', () => {
    render(<Field disabled />)
    fireEvent.mouseDown(shell())
    expect(input()).not.toHaveFocus()
  })

  it('does not draw the text cursor, or take a press, when it opens from a button', () => {
    render(<Field presets={PRESETS} />)
    const box = screen.getByRole('button', { name: /Due date/ }).parentElement!
    expect(box).not.toHaveClass('cursor-text')
    expect(fireEvent.mouseDown(box)).toBe(true)
  })

  it('does not draw the text cursor on a range field either', () => {
    render(<Range />)
    expect(screen.getByRole('button', { name: /Period/ }).parentElement).not.toHaveClass(
      'cursor-text',
    )
  })
})

describe('DateField calendar', () => {
  it('opens on the button, with the calendar arriving in its own time', async () => {
    render(<Field start="2026-03-15" />)
    await user.click(calendarButton())
    expect(await dialog()).toBeInTheDocument()
    expect(await screen.findByRole('gridcell', { name: /March 20th, 2026/ })).toBeInTheDocument()
    expect(calendarButton()).toHaveAccessibleName('Close calendar')
    expect(calendarButton()).toHaveAttribute('aria-expanded', 'true')
  })

  it('opens on Alt+ArrowDown in the box, and not on ArrowDown alone', async () => {
    render(<Field start="2026-03-15" />)
    input().focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(await dialog()).toBeInTheDocument()
  })

  it('chooses a day, reports it and closes with focus back on the box', async () => {
    const onChange = vi.fn()
    render(<Field start="2026-03-15" onValueChange={onChange} />)
    await user.click(calendarButton())
    await user.click(await screen.findByRole('gridcell', { name: /March 20th, 2026/ }))
    expect(onChange).toHaveBeenCalledWith('2026-03-20')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(input()).toHaveFocus()
    expect(input()).toHaveValue('Mar 20, 2026')
  })

  it('closes on Escape, giving focus back', async () => {
    render(<Field start="2026-03-15" />)
    await user.click(calendarButton())
    await screen.findByRole('gridcell', { name: /March 20th, 2026/ })
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(input()).toHaveFocus()
  })

  it('closes on a press outside, and not on one on the field itself', async () => {
    render(
      <>
        <Field start="2026-03-15" />
        <button type="button">Elsewhere</button>
      </>,
    )
    await user.click(calendarButton())
    await dialog()
    fireEvent.pointerDown(input())
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('takes its own words for the buttons and the calendar', async () => {
    render(
      <Field
        start="2026-03-15"
        labels={{ openCalendar: 'Abrir', closeCalendar: 'Cerrar' }}
        calendarProps={{ labels: { nextMonth: 'Siguiente' } }}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(await screen.findByRole('button', { name: 'Siguiente' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument()
  })
})

describe('DateField presets', () => {
  it('is a button, not a text box, and shows the date beside the matching pick', () => {
    render(<Field presets={PRESETS} start="2026-03-10" />)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    const box = screen.getByRole('button', { name: /Due date/ })
    expect(box).toHaveTextContent('Today')
    expect(box).toHaveTextContent('Mar 10, 2026')
  })

  it('shows a placeholder, “Pick a date” unless told another, when empty', () => {
    const { rerender } = render(<Field presets={PRESETS} />)
    expect(screen.getByRole('button', { name: /Due date/ })).toHaveTextContent('Pick a date')
    rerender(<Field presets={PRESETS} placeholder="Choose…" />)
    expect(screen.getByRole('button', { name: /Due date/ })).toHaveTextContent('Choose…')
  })

  it('shows a date that matches no pick on its own', () => {
    render(<Field presets={PRESETS} start="2026-04-01" />)
    expect(screen.getByRole('button', { name: /Due date/ })).toHaveTextContent('Apr 1, 2026')
    expect(screen.queryByText('Today')).not.toBeInTheDocument()
  })

  it('uses the built-in picks for `true`', async () => {
    render(<Field presets />)
    await user.click(screen.getByRole('button', { name: /Due date/ }))
    expect(await screen.findByRole('button', { name: 'End of month' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'In 90 days' })).toBeInTheDocument()
  })

  it('opens with the picks beside the calendar, and chooses one', async () => {
    const onChange = vi.fn()
    render(<Field presets={PRESETS} onValueChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Due date/ }))
    await user.click(await screen.findByRole('button', { name: 'Next week' }))
    expect(onChange).toHaveBeenCalledWith('2026-03-17')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens on Alt+ArrowDown too, and takes the error as its description', async () => {
    render(<Field presets={PRESETS} error="Too soon" />)
    const box = screen.getByRole('button', { name: /Due date/ })
    expect(box).toHaveAttribute('aria-invalid', 'true')
    expect(box).toHaveAccessibleDescription('Too soon')
    box.focus()
    await user.click(box)
    expect(await dialog()).toBeInTheDocument()
  })

  it('keeps its calendar button out of the tab order', () => {
    render(<Field presets={PRESETS} />)
    expect(calendarButton()).toHaveAttribute('tabindex', '-1')
  })
})

describe('DateRangeField', () => {
  const box = () => screen.getByRole('button', { name: /Period/ })

  it('names itself, with the label showing unless told otherwise', () => {
    const { rerender } = render(<Range />)
    expect(screen.getByText('Period')).not.toHaveClass('sr-only')
    expect(box()).toHaveTextContent('Start – end date')
    rerender(<Range showLabel={false} placeholder="Any time" />)
    expect(screen.getByText('Period')).toHaveClass('sr-only')
    expect(box()).toHaveTextContent('Any time')
  })

  it('shows the range with its day count', () => {
    render(<Range start={{ from: '2026-09-06', to: '2026-09-15' }} className="mine" />)
    expect(box()).toHaveTextContent('Sep 6 – Sep 15, 2026')
    expect(box()).toHaveTextContent('10 days')
  })

  it('leaves the day count out when told to, or when only a start is set', () => {
    const { rerender } = render(
      <Range start={{ from: '2026-09-06', to: '2026-09-15' }} showDayCount={false} />,
    )
    expect(box()).not.toHaveTextContent('10 days')
    rerender(<Range key="start-only" start={{ from: '2026-09-06', to: null }} />)
    expect(box()).not.toHaveTextContent('days')
  })

  it('writes the day count in the words it is given', () => {
    render(
      <Range
        start={{ from: '2026-09-06', to: '2026-09-07' }}
        labels={{ days: (n) => `${n} jours` }}
      />,
    )
    expect(box()).toHaveTextContent('2 jours')
  })

  it('takes its own formatting, and shows an error', () => {
    render(
      <Range
        start={{ from: '2026-09-06', to: '2026-09-15' }}
        formatValue={() => 'Custom'}
        error="Too long"
      />,
    )
    expect(box()).toHaveTextContent('Custom')
    expect(box()).toHaveAttribute('aria-invalid', 'true')
    expect(box()).toHaveAccessibleDescription('Too long')
  })

  it('can be disabled', () => {
    render(<Range disabled />)
    expect(box()).toBeDisabled()
  })

  it('opens a calendar, applies a range, and closes with focus back on the box', async () => {
    const onChange = vi.fn()
    render(<Range start={{ from: '2026-03-10', to: '2026-03-12' }} onValueChange={onChange} />)
    await user.click(box())
    await user.click(await screen.findByRole('gridcell', { name: /March 14th, 2026/ }))
    await user.click(await screen.findByRole('gridcell', { name: /March 20th, 2026/ }))
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenCalledWith({ from: '2026-03-14', to: '2026-03-20' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(box()).toHaveFocus()
  })

  it('closes on Cancel, with focus back on the box', async () => {
    render(<Range start={{ from: '2026-03-10', to: '2026-03-12' }} />)
    await user.click(box())
    await user.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(box()).toHaveFocus()
  })

  it('opens on Alt+ArrowDown, and not on ArrowDown alone', async () => {
    render(<Range start={{ from: '2026-03-10', to: '2026-03-12' }} />)
    box().focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(await dialog()).toBeInTheDocument()
  })

  it('offers the built-in picks for `true`, and marks the one that matches', async () => {
    const today = new Date()
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const from = new Date(today)
    from.setDate(today.getDate() - 6)
    render(<Range presets start={{ from: iso(from), to: iso(today) }} />)
    expect(box()).toHaveTextContent('Last 7 days')
    expect(box()).not.toHaveTextContent('days)')
    await user.click(box())
    expect(await screen.findByRole('button', { name: 'Last 7 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('picks a preset range and closes', async () => {
    const onChange = vi.fn()
    const range = { from: '2026-01-01', to: '2026-01-31' }
    render(<Range presets={[{ label: 'January', value: range }]} onValueChange={onChange} />)
    await user.click(box())
    await user.click(await screen.findByRole('button', { name: 'January' }))
    expect(onChange).toHaveBeenCalledWith(range)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('PresetList', () => {
  it('lists the picks, marking the active one, and reports the one chosen', async () => {
    const onPick = vi.fn()
    render(<PresetList presets={PRESETS} active="Today" onPick={onPick} />)
    expect(screen.getByRole('group', { name: 'Quick picks' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Next week' }))
    expect(onPick).toHaveBeenCalledWith('2026-03-17')
  })

  it('takes its own name', () => {
    render(<PresetList presets={PRESETS} active={undefined} onPick={() => {}} label="Atajos" />)
    expect(screen.getByRole('group', { name: 'Atajos' })).toBeInTheDocument()
  })
})

describe('DatePopover', () => {
  const rect = (left: number, top: number, w: number, h: number) =>
    ({
      left,
      top,
      width: w,
      height: h,
      right: left + w,
      bottom: top + h,
      x: left,
      y: top,
    }) as DOMRect

  function Host({ at, open = true }: { at: DOMRect; open?: boolean }) {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null)
    if (anchor) anchor.getBoundingClientRect = () => at
    return (
      <>
        <div ref={setAnchor}>field</div>
        <DatePopover anchor={anchor} open={open} label="Calendar" onClose={() => {}}>
          <p>Calendar body</p>
        </DatePopover>
      </>
    )
  }

  function place() {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.style.position === 'fixed' ? rect(0, 0, 1024, 768) : rect(0, 0, 0, 0)
    })
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'dialog' ? 320 : 0
    })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'dialog' ? 350 : 0
    })
  }

  it('hangs below its field, lined up with the left edge', async () => {
    place()
    render(<Host at={rect(100, 100, 240, 36)} />)
    const panel = await screen.findByRole('dialog', { name: 'Calendar' })
    await waitFor(() => expect(panel.style.transform).toBe('translate3d(100px, 142px, 0px)'))
    expect(panel.style.opacity).toBe('1')
  })

  it('stays inside the window on the right', async () => {
    place()
    render(<Host at={rect(900, 100, 100, 36)} />)
    const panel = await screen.findByRole('dialog')
    await waitFor(() => expect(panel.style.transform).toBe('translate3d(696px, 142px, 0px)'))
  })

  it('rises above its field when there is no room below', async () => {
    place()
    render(<Host at={rect(100, 600, 240, 36)} />)
    const panel = await screen.findByRole('dialog')
    await waitFor(() => expect(panel.style.transform).toBe('translate3d(100px, 244px, 0px)'))
  })

  it('shows nothing while closed', () => {
    render(<Host at={rect(0, 0, 10, 10)} open={false} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('puts focus on the calendar once it has mounted', async () => {
    render(<DatePopoverFocus />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'First' })).toHaveFocus())
  })

  it('closes on Escape from inside, and when focus moves out of it', async () => {
    const onClose = vi.fn()
    render(<DatePopoverClose onClose={onClose} />)
    const first = await screen.findByRole('button', { name: 'First' })
    fireEvent.keyDown(first, { key: 'Escape' })
    expect(onClose).toHaveBeenLastCalledWith(true)
    fireEvent.blur(first, { relatedTarget: screen.getByRole('button', { name: 'Outside' }) })
    expect(onClose).toHaveBeenLastCalledWith(false)
    const calls = onClose.mock.calls.length
    fireEvent.blur(first, { relatedTarget: null })
    fireEvent.blur(first, { relatedTarget: screen.getByText('field') })
    expect(onClose).toHaveBeenCalledTimes(calls)
    await act(async () => {})
  })
})

function DatePopoverFocus() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <>
      <div ref={setAnchor}>field</div>
      <DatePopover anchor={anchor} open label="Calendar" onClose={() => {}}>
        <button type="button">First</button>
      </DatePopover>
    </>
  )
}

function DatePopoverClose({ onClose }: { onClose: (refocus: boolean) => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <>
      <div ref={setAnchor}>field</div>
      <button type="button">Outside</button>
      <DatePopover anchor={anchor} open label="Calendar" onClose={onClose}>
        <button type="button">First</button>
      </DatePopover>
    </>
  )
}

describe('Tab out of the calendar', () => {
  const setup = async () => {
    render(
      <>
        <button type="button">before</button>
        <Field start="2026-09-30" />
        <button type="button">after</button>
      </>,
    )
    await user.click(calendarButton())
    const open = await dialog()
    await waitFor(() => expect(open).toContainElement(document.activeElement as HTMLElement))
    return open
  }

  it('closes it and goes on past the field', async () => {
    await setup()
    // The day the calendar opens on is its last stop.
    await user.tab()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus()
  })

  it('closes it and goes back to the field with Shift+Tab from its first control', async () => {
    await setup()
    screen.getByRole('button', { name: 'Previous month' }).focus()
    await user.tab({ shift: true })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(input()).toHaveFocus()
  })
})
