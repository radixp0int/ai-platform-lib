import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptySourceScope } from './source-scope'
import { SourcePicker } from './source-picker'
import type { PickerSource, SourcePickerProps, SourceScope } from './types'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

// The popover's `pointer-events: auto` is a stylesheet rule these tests do not load.
const user = userEvent.setup({ pointerEventsCheck: 0 })

const SOURCES: PickerSource[] = [
  { id: 'drive', name: 'Shared drive', kind: 'Drive', count: 1200 },
  {
    id: 'wiki',
    name: 'Team wiki',
    kind: 'Site',
    note: { text: 'Not synced since Nov 23', warning: true },
  },
  { id: 'api', name: 'Pricing API', note: { text: 'Read only' } },
  { id: 'empty', name: 'Archive', disabled: true },
]

function Host({
  start = emptySourceScope(),
  onValueChange,
  ...props
}: Partial<SourcePickerProps> & { start?: SourceScope }) {
  const [value, setValue] = useState(start)
  return (
    <SourcePicker
      sources={SOURCES}
      {...props}
      value={value}
      onValueChange={(next) => {
        setValue(next)
        onValueChange?.(next)
      }}
    />
  )
}

// The overlay layer outlives each test, so the popover's buttons can come before the trigger.
const trigger = () => document.querySelector('button[aria-haspopup="dialog"]') as HTMLElement
const open = () => user.click(trigger())
const panel = () => screen.getByRole('dialog', { name: /Choose/ })

describe('SourcePicker button', () => {
  it('says all sources are read when nothing is narrowed', () => {
    render(<Host />)
    expect(trigger()).toHaveTextContent('All sources')
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog')
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('names what is picked, and offers to read everything again', async () => {
    const onChange = vi.fn()
    render(
      <Host
        start={{ picked: [{ id: 'drive', name: 'Shared drive' }], range: 'any' }}
        onValueChange={onChange}
      />,
    )
    expect(trigger()).toHaveTextContent('Shared drive')
    await user.click(screen.getByRole('button', { name: 'Read all sources again' }))
    expect(onChange).toHaveBeenCalledWith({ picked: [], range: 'any' })
  })

  it('lets the host do the clearing when it has more to clear', async () => {
    const onClear = vi.fn()
    const onChange = vi.fn()
    render(
      <Host
        start={{ picked: [{ id: 'drive', name: 'Shared drive' }], range: 'any' }}
        onClear={onClear}
        onValueChange={onChange}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Read all sources again' }))
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('counts the filters the app holds beyond its own, in the singular or the plural', () => {
    const { rerender } = render(
      <SourcePicker
        value={emptySourceScope()}
        onValueChange={() => {}}
        sources={SOURCES}
        moreFilters={1}
      />,
    )
    expect(trigger()).toHaveTextContent('All sources +1 filter')
    rerender(
      <SourcePicker
        value={emptySourceScope()}
        onValueChange={() => {}}
        sources={SOURCES}
        moreFilters={3}
      />,
    )
    expect(trigger()).toHaveTextContent('All sources +3 filters')
  })

  it('shows how much the next question reads, in the unit it is given', () => {
    const scope: SourceScope = { picked: [{ id: 'drive', name: 'Shared drive' }], range: 'any' }
    const { rerender } = render(
      <SourcePicker value={scope} onValueChange={() => {}} sources={SOURCES} count={1204} />,
    )
    expect(screen.getByText('1,204 items')).toBeInTheDocument()
    rerender(
      <SourcePicker
        value={scope}
        onValueChange={() => {}}
        sources={SOURCES}
        count={1}
        unit="documents"
      />,
    )
    expect(screen.getByText('1 document')).toBeInTheDocument()
  })

  it('cannot be used when disabled', () => {
    const scope: SourceScope = { picked: [{ id: 'drive', name: 'Shared drive' }], range: 'any' }
    render(<SourcePicker value={scope} onValueChange={() => {}} sources={SOURCES} disabled />)
    for (const b of screen.getAllByRole('button')) expect(b).toBeDisabled()
  })

  it('takes a class', () => {
    const { container } = render(<Host className="mine" />)
    expect(container.firstElementChild).toHaveClass('mine')
  })
})

describe('SourcePicker short list', () => {
  it('opens a dialog with the sources, and closes on a second press', async () => {
    render(<Host />)
    await open()
    expect(panel()).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sources' })).toBeInTheDocument()
    expect(screen.getByText('All are read. Pick to narrow.')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')).toHaveLength(4)
    await user.click(trigger())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows each source’s kind and note, a warning in the caution colour, and its count', async () => {
    render(<Host />)
    await open()
    expect(screen.getByText('Drive')).toBeInTheDocument()
    expect(screen.getByText('Site · Not synced since Nov 23')).toHaveClass('text-warning')
    expect(screen.getByText('Read only')).toHaveClass('text-ink-soft')
    expect(screen.getByText('1,200')).toBeInTheDocument()
  })

  it('picks and unpicks, and says how many are picked', async () => {
    const onChange = vi.fn()
    render(<Host onValueChange={onChange} />)
    await open()
    await user.click(screen.getByRole('checkbox', { name: /Shared drive/ }))
    expect(onChange).toHaveBeenLastCalledWith({
      picked: [{ id: 'drive', name: 'Shared drive' }],
      range: 'any',
    })
    expect(screen.getByText('1 picked')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: /Shared drive/ }))
    expect(onChange).toHaveBeenLastCalledWith({ picked: [], range: 'any' })
  })

  it('cannot pick a disabled source', () => {
    render(<Host />)
    return open().then(() =>
      expect(screen.getByRole('checkbox', { name: /Archive/ })).toBeDisabled(),
    )
  })

  it('narrows the list as the words are typed, by name or kind', async () => {
    render(<Host />)
    await open()
    await user.type(screen.getByRole('textbox', { name: 'Find a source' }), 'wiki')
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    await user.clear(screen.getByRole('textbox'))
    await user.type(screen.getByRole('textbox'), 'drive')
    expect(screen.getByRole('checkbox', { name: /Shared drive/ })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /Team wiki/ })).not.toBeInTheDocument()
  })

  it('says what to try when nothing matches, or that there is nothing yet', async () => {
    const { unmount } = render(<Host />)
    await open()
    await user.type(screen.getByRole('textbox'), 'zzz')
    expect(screen.getByText('No source matches “zzz”. Try part of a name.')).toBeInTheDocument()
    unmount()
    render(<Host sources={[]} />)
    await open()
    expect(screen.getByText('No sources to show yet.')).toBeInTheDocument()
  })

  it('names things in the words it is given', async () => {
    render(<Host noun={{ one: 'account', many: 'accounts' }} />)
    expect(trigger()).toHaveTextContent('All accounts')
    await open()
    expect(screen.getByRole('dialog', { name: 'Choose accounts' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Find an account' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Accounts' })).toBeInTheDocument()
  })

  it('has a button for the full filters, closing itself first, with words that can change', async () => {
    const onAllFilters = vi.fn()
    const { unmount } = render(<Host onAllFilters={onAllFilters} />)
    await open()
    await user.click(screen.getByRole('button', { name: 'All filters' }))
    expect(onAllFilters).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    unmount()
    render(<Host onAllFilters={onAllFilters} allFiltersLabel="More filters" />)
    await open()
    expect(screen.getByRole('button', { name: 'More filters' })).toBeInTheDocument()
  })

  it('says how much is in scope in its footer, when it knows', async () => {
    render(<Host count={52} unit="documents" />)
    await open()
    expect(screen.getByText('52 documents in scope')).toBeInTheDocument()
  })

  it('has no footer with nothing to say or do', async () => {
    render(<Host />)
    await open()
    expect(panel().querySelector('.border-t')).toBeNull()
  })
})

describe('SourcePicker dates', () => {
  it('offers the date ranges, and reports the one chosen', async () => {
    const onChange = vi.fn()
    render(<Host onValueChange={onChange} />)
    await open()
    expect(screen.getByRole('group', { name: 'Dates' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '30 days' }))
    expect(onChange).toHaveBeenCalledWith({ picked: [], range: '30' })
    expect(trigger()).toHaveTextContent('All sources, last 30 days')
  })

  it('has no date control when there is only one range', async () => {
    render(<Host ranges={[{ value: 'any', label: 'Any time' }]} />)
    await open()
    expect(screen.queryByRole('group', { name: 'Dates' })).not.toBeInTheDocument()
  })

  it('asks for a first and last day on a custom range, and clears one when it is emptied', async () => {
    const onChange = vi.fn()
    render(
      <Host start={{ picked: [], range: 'custom', from: '2026-11-01' }} onValueChange={onChange} />,
    )
    await open()
    const from = screen.getByLabelText('From')
    const to = screen.getByLabelText('To')
    expect(from).toHaveValue('2026-11-01')
    expect(to).toHaveValue('')
    fireEvent.change(to, { target: { value: '2026-11-24' } })
    expect(onChange).toHaveBeenLastCalledWith({
      picked: [],
      range: 'custom',
      from: '2026-11-01',
      to: '2026-11-24',
    })
    fireEvent.change(from, { target: { value: '' } })
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ from: undefined }))
  })
})

describe('SourcePicker placement', () => {
  const rect = (top: number, bottom: number) =>
    ({
      left: 10,
      right: 210,
      top,
      bottom,
      width: 200,
      height: bottom - top,
      x: 10,
      y: top,
    }) as DOMRect

  function place(anchor: DOMRect) {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('aria-haspopup') === 'dialog' ? anchor : rect(0, 0)
    })
  }

  it('opens below the button when there is room', async () => {
    place(rect(100, 132))
    render(<Host />)
    await open()
    expect(panel().style.top).not.toBe('')
    expect(panel().style.bottom).toBe('')
  })

  it('opens above it when there is not', async () => {
    place(rect(700, 732))
    render(<Host />)
    await open()
    expect(panel().style.bottom).not.toBe('')
  })

  it('measures again when the window is resized', async () => {
    place(rect(100, 132))
    render(<Host />)
    await open()
    place(rect(700, 732))
    fireEvent(window, new Event('resize'))
    expect(panel().style.bottom).not.toBe('')
  })
})

describe('SourcePicker long list', () => {
  const long = (extra: Partial<SourcePickerProps> = {}) => ({
    onSearch: vi.fn(),
    total: 20412,
    ...extra,
  })

  it('asks the host for the first matches when it opens, and says how many there are in all', async () => {
    const props = long()
    render(<Host {...props} />)
    await open()
    expect(props.onSearch).toHaveBeenCalledWith('')
    expect(screen.getByRole('heading', { name: 'Used lately' })).toBeInTheDocument()
    expect(screen.getByText('20,412 in all')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Search 20,412 sources')
    expect(screen.getByText('Search by name to find the rest.')).toBeInTheDocument()
  })

  it('asks again a moment after typing stops, not on every key', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const props = long()
    render(<Host {...props} />)
    fireEvent.click(trigger())
    vi.mocked(props.onSearch).mockClear()
    const box = screen.getByRole('textbox')
    fireEvent.change(box, { target: { value: 'inv' } })
    act(() => {
      vi.advanceTimersByTime(100)
    })
    fireEvent.change(box, { target: { value: 'invoice ' } })
    act(() => {
      vi.advanceTimersByTime(199)
    })
    expect(props.onSearch).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Searching…')
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(props.onSearch).toHaveBeenCalledTimes(1)
    expect(props.onSearch).toHaveBeenCalledWith('invoice')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('says it is searching while the host is, and shows what was found', () => {
    const props = long({ searching: true })
    const { rerender } = render(<Host {...props} />)
    fireEvent.click(trigger())
    expect(screen.getByRole('status')).toBeInTheDocument()
    rerender(<Host {...props} searching={false} />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'wiki' } })
    expect(screen.getByRole('heading', { name: 'Matches' })).toBeInTheDocument()
  })

  it('says how many matches there are, and how many of them are showing', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const props = long({ matchCount: 3 })
    const { rerender } = render(<Host {...props} sources={SOURCES.slice(0, 3)} />)
    fireEvent.click(trigger())
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'a' } })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.getByText('3 found')).toBeInTheDocument()
    rerender(<Host {...props} matchCount={1200} sources={SOURCES.slice(0, 3)} />)
    expect(screen.getByText('Showing 3 of 1,200')).toBeInTheDocument()
  })

  it('offers to use the search as one filter, and does', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const onChange = vi.fn()
    const props = long({ matchCount: 40, onValueChange: onChange })
    render(
      <Host
        {...props}
        start={{
          picked: [
            { id: 'wiki', name: 'Team wiki' },
            { id: 'drive', name: 'Shared drive' },
          ],
          range: 'any',
        }}
      />,
    )
    fireEvent.click(trigger())
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'wiki' } })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    fireEvent.click(screen.getByRole('button', { name: /Use “wiki” as a filter · 40 sources/ }))
    expect(onChange).toHaveBeenLastCalledWith({
      picked: [{ id: 'drive', name: 'Shared drive' }],
      search: { query: 'wiki', count: 40 },
      range: 'any',
    })
    expect(screen.getByRole('textbox')).toHaveValue('')
  })

  it('does not offer it for a search already in use, or one that found nothing', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const props = long({ matchCount: 0 })
    render(<Host {...props} />)
    fireEvent.click(trigger())
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'zzz' } })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.queryByRole('button', { name: /as a filter/ })).not.toBeInTheDocument()
  })

  it('shows what is picked as chips that can each be taken off', () => {
    const onChange = vi.fn()
    render(
      <Host
        {...long({ onValueChange: onChange })}
        start={{
          picked: [{ id: 'wiki', name: 'Team wiki' }],
          search: { query: 'invoice', count: 12 },
          range: 'any',
        }}
      />,
    )
    fireEvent.click(trigger())
    const group = screen.getByRole('group', { name: 'Picked' })
    expect(group).toHaveTextContent('Name contains')
    expect(group).toHaveTextContent('Team wiki')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Team wiki' }))
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ picked: [] }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Name contains invoice' }))
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ search: undefined }))
  })

  it('folds a long run of picks into one chip, and clears them together', () => {
    const onChange = vi.fn()
    const picked = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: `Source ${id}` }))
    render(<Host {...long({ onValueChange: onChange })} start={{ picked, range: 'any' }} />)
    fireEvent.click(trigger())
    expect(screen.getByText('4 picked')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove 4 picked' }))
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ picked: [] }))
  })

  it('shows nothing picked when nothing is', () => {
    render(<Host {...long()} />)
    fireEvent.click(trigger())
    expect(screen.queryByRole('group', { name: 'Picked' })).not.toBeInTheDocument()
  })

  it('stops a pending search when it is closed', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const props = long()
    const { unmount } = render(<Host {...props} />)
    fireEvent.click(trigger())
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'x' } })
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
