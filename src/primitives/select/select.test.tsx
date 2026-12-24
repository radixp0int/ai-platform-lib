import { createRef, Profiler } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Select } from './select'
import type { SelectOption } from './types'

// jsdom does not scroll, so the list's scroll-into-view has nothing to call.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  Element.prototype.scrollIntoView = vi.fn()
})

const FRUIT: SelectOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'blueberry', label: 'Blueberry', disabled: true },
  { value: 'cherry', label: 'Cherry' },
]

const box = () => screen.getByRole('combobox')
const list = () => screen.getByRole('listbox')
const option = (name: string) => screen.getByRole('option', { name })
const open = async () => {
  await userEvent.click(box())
  return list()
}

describe('Select', () => {
  it('shows its placeholder until something is chosen, as a closed combobox', () => {
    render(<Select aria-label="Fruit" options={FRUIT} placeholder="Pick one" />)
    expect(box()).toHaveTextContent('Pick one')
    expect(box()).toHaveAttribute('aria-expanded', 'false')
    expect(box()).toHaveAttribute('aria-haspopup', 'listbox')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('shows the label of the value it starts on, or has been given', () => {
    const { rerender } = render(<Select aria-label="Fruit" options={FRUIT} defaultValue="banana" />)
    expect(box()).toHaveTextContent('Banana')
    rerender(<Select aria-label="Fruit" options={FRUIT} value="cherry" />)
    expect(box()).toHaveTextContent('Cherry')
  })

  it('matches a number to the same text, as a native select does', () => {
    render(
      <Select
        aria-label="Size"
        options={[
          { value: 25, label: 'Twenty-five' },
          { value: 50, label: 'Fifty' },
        ]}
        value="25"
      />,
    )
    expect(box()).toHaveTextContent('Twenty-five')
  })

  it('has no value when it is given null', () => {
    render(<Select aria-label="Fruit" options={FRUIT} value={null} placeholder="None" />)
    expect(box()).toHaveTextContent('None')
  })

  it('opens a list of its options, and closes it again on a second click', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    await open()
    expect(box()).toHaveAttribute('aria-expanded', 'true')
    expect(box()).toHaveAttribute('aria-controls', list().id)
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Apple',
      'Banana',
      'Blueberry',
      'Cherry',
    ])
    await userEvent.click(box())
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('does not rerender the list for a scroll that leaves placement unchanged', async () => {
    const commits = vi.fn()
    render(
      <Profiler id="select" onRender={commits}>
        <Select aria-label="Fruit" options={FRUIT} />
      </Profiler>,
    )
    await open()
    const before = commits.mock.calls.length
    fireEvent.scroll(list().parentElement!)
    expect(commits).toHaveBeenCalledTimes(before)
  })

  it('marks the chosen option and opens on it', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} defaultValue="banana" />)
    await open()
    expect(option('Banana')).toHaveAttribute('aria-selected', 'true')
    expect(option('Apple')).toHaveAttribute('aria-selected', 'false')
    expect(box()).toHaveAttribute('aria-activedescendant', option('Banana').id)
  })

  it('cannot be opened when disabled', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} disabled />)
    await userEvent.click(box())
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(box()).toBeDisabled()
  })

  it('takes a small size and a class', () => {
    const { container } = render(
      <Select aria-label="Fruit" options={FRUIT} size="sm" className="mine" />,
    )
    expect(box()).toHaveClass('h-8')
    expect(container.firstElementChild).toHaveClass('mine')
  })

  it('submits its value with a form through a hidden input', () => {
    const { container, rerender } = render(
      <Select aria-label="Fruit" options={FRUIT} name="fruit" defaultValue="apple" />,
    )
    expect(container.querySelector('input[type="hidden"]')).toHaveValue('apple')
    rerender(<Select aria-label="Fruit" options={FRUIT} name="fruit" value={null} />)
    expect(container.querySelector('input[type="hidden"]')).toHaveValue('')
  })

  it('says when it is required or invalid', () => {
    const { rerender } = render(
      <Select aria-label="Fruit" options={FRUIT} required aria-invalid describedby-x="" />,
    )
    expect(box()).toHaveAttribute('aria-required', 'true')
    expect(box()).toHaveAttribute('aria-invalid', 'true')
    expect(box()).toHaveClass('border-danger')
    rerender(<Select aria-label="Fruit" options={FRUIT} aria-invalid="true" />)
    expect(box()).toHaveAttribute('aria-invalid', 'true')
    rerender(
      <Select aria-label="Fruit" options={FRUIT} aria-invalid="false" aria-describedby="x" />,
    )
    expect(box()).not.toHaveAttribute('aria-invalid')
    expect(box()).toHaveAttribute('aria-describedby', 'x')
  })

  it('keeps a red ring on an invalid select while it is open', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} aria-invalid />)
    await open()
    expect(box()).toHaveClass('ring-danger/15')
  })

  it('hands its button to a function ref or an object ref', () => {
    const fn = vi.fn()
    const object = createRef<HTMLButtonElement>()
    const { rerender } = render(<Select aria-label="Fruit" options={FRUIT} ref={fn} />)
    expect(fn).toHaveBeenCalledWith(box())
    rerender(<Select aria-label="Fruit" options={FRUIT} ref={object} />)
    expect(object.current).toBe(box())
  })

  it('uses the id it is given', () => {
    render(<Select aria-label="Fruit" options={FRUIT} id="fruit" />)
    expect(box()).toHaveAttribute('id', 'fruit')
  })
})

describe('Select label and actions', () => {
  it('labels the box with a visible label', async () => {
    render(<Select label="Fruit" options={FRUIT} />)
    expect(screen.getByRole('combobox', { name: 'Fruit' })).toBeInTheDocument()
    await open()
    expect(screen.getByRole('listbox', { name: 'Fruit' })).toBeInTheDocument()
  })

  it('labels the list the way it is labelled from outside', async () => {
    const { rerender } = render(<Select aria-label="Fruit picker" options={FRUIT} />)
    await open()
    expect(screen.getByRole('listbox', { name: 'Fruit picker' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    rerender(
      <>
        <span id="outer">Outer name</span>
        <Select aria-labelledby="outer" options={FRUIT} />
      </>,
    )
    await userEvent.click(box())
    expect(screen.getByRole('listbox', { name: 'Outer name' })).toBeInTheDocument()
  })

  it('has an action on the label’s line, with a plus unless told another icon', async () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <Select label="Client" options={FRUIT} action={{ label: 'New client', onSelect }} />,
    )
    const action = screen.getByRole('button', { name: 'New client' })
    expect(action.querySelector('svg')).toBeInTheDocument()
    await userEvent.click(action)
    expect(onSelect).toHaveBeenCalledTimes(1)
    rerender(
      <Select
        label="Client"
        options={FRUIT}
        action={{ label: 'New client', onSelect, icon: <i data-testid="mine" /> }}
      />,
    )
    expect(screen.getByTestId('mine')).toBeInTheDocument()
    rerender(
      <Select
        label="Client"
        options={FRUIT}
        action={{ label: 'New client', onSelect, icon: null }}
      />,
    )
    expect(screen.getByRole('button', { name: 'New client' }).querySelector('svg')).toBeNull()
  })

  it('cannot use its action when the select, or the action, is disabled', () => {
    const { rerender } = render(
      <Select
        label="Client"
        options={FRUIT}
        disabled
        action={{ label: 'New', onSelect: () => {} }}
      />,
    )
    expect(screen.getByRole('button', { name: 'New' })).toBeDisabled()
    rerender(
      <Select
        label="Client"
        options={FRUIT}
        action={{ label: 'New', onSelect: () => {}, disabled: true }}
      />,
    )
    expect(screen.getByRole('button', { name: 'New' })).toBeDisabled()
  })

  it('has a last row in the list for something that belongs with the options', async () => {
    const onSelect = vi.fn()
    render(
      <Select
        aria-label="Fruit"
        options={FRUIT}
        listAction={{ label: 'Import fruit', onSelect }}
      />,
    )
    await open()
    await userEvent.click(option('Import fruit'))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('draws a rule above it only when there are options, and can take its own icon', async () => {
    const listAction = { label: 'Import', onSelect: () => {}, icon: <i data-testid="mine" /> }
    const { rerender } = render(
      <Select aria-label="Fruit" options={FRUIT} listAction={listAction} />,
    )
    await open()
    expect(list().querySelector('[aria-hidden="true"].h-px')).toBeInTheDocument()
    expect(screen.getByTestId('mine')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    rerender(
      <Select
        aria-label="Fruit"
        options={[]}
        listAction={{ label: 'Import', onSelect: () => {} }}
      />,
    )
    await userEvent.click(box())
    expect(list().querySelector('.h-px')).toBeNull()
  })

  it('does not run a disabled list action', async () => {
    const onSelect = vi.fn()
    render(
      <Select
        aria-label="Fruit"
        options={FRUIT}
        listAction={{ label: 'Import', onSelect, disabled: true }}
      />,
    )
    await open()
    await userEvent.click(option('Import'))
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('says so when there is nothing to choose', async () => {
    render(<Select aria-label="Fruit" options={[]} empty="No fruit" />)
    await open()
    expect(screen.getByText('No fruit')).toBeInTheDocument()
  })

  it('shows an empty list when it has no words for it either', async () => {
    render(<Select aria-label="Fruit" options={[]} />)
    await open()
    expect(screen.queryAllByRole('option')).toHaveLength(0)
  })

  it('sets options in groups under their names, in the order the groups first appear', async () => {
    render(
      <Select
        aria-label="Food"
        options={[
          { value: 'a', label: 'Apple', group: 'Fruit' },
          { value: 'c', label: 'Carrot', group: 'Veg' },
          { value: 'b', label: 'Banana', group: 'Fruit' },
          { value: 'x', label: 'Loose' },
        ]}
      />,
    )
    await open()
    const groups = screen.getAllByRole('group')
    expect(groups.map((g) => g.textContent)).toEqual(['FruitAppleBanana', 'VegCarrot'])
    expect(within(groups[0]).getByText('Fruit')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Loose' })).toBeInTheDocument()
  })
})

describe('Select choosing', () => {
  it('reports the value of the option clicked, number or string', async () => {
    const onChange = vi.fn()
    render(
      <Select
        aria-label="Size"
        onValueChange={onChange}
        options={[
          { value: 25, label: 'Twenty-five' },
          { value: 'big', label: 'Big' },
        ]}
      />,
    )
    await open()
    await userEvent.click(option('Twenty-five'))
    expect(onChange).toHaveBeenCalledWith(25)
    expect(box()).toHaveTextContent('Twenty-five')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('does not report the value it already has', async () => {
    const onChange = vi.fn()
    render(
      <Select aria-label="Fruit" options={FRUIT} defaultValue="apple" onValueChange={onChange} />,
    )
    await open()
    await userEvent.click(option('Apple'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('leaves what it shows to its owner when controlled', async () => {
    const onChange = vi.fn()
    render(<Select aria-label="Fruit" options={FRUIT} value="apple" onValueChange={onChange} />)
    await open()
    await userEvent.click(option('Cherry'))
    expect(onChange).toHaveBeenCalledWith('cherry')
    expect(box()).toHaveTextContent('Apple')
  })

  it('works without an onChange', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    await open()
    await userEvent.click(option('Cherry'))
    expect(box()).toHaveTextContent('Cherry')
  })

  it('cannot choose a disabled option', async () => {
    const onChange = vi.fn()
    render(<Select aria-label="Fruit" options={FRUIT} onValueChange={onChange} />)
    await open()
    await userEvent.click(option('Blueberry'))
    expect(onChange).not.toHaveBeenCalled()
    expect(option('Blueberry')).toHaveAttribute('aria-disabled', 'true')
  })

  it('highlights the option under the pointer, but not a disabled one', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    await open()
    fireEvent.mouseMove(option('Cherry'))
    expect(box()).toHaveAttribute('aria-activedescendant', option('Cherry').id)
    fireEvent.mouseMove(option('Blueberry'))
    expect(box()).toHaveAttribute('aria-activedescendant', option('Cherry').id)
    fireEvent.mouseMove(option('Cherry'))
    expect(box()).toHaveAttribute('aria-activedescendant', option('Cherry').id)
  })

  it('closes on a press outside, but not on one in the list or on the box', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    await open()
    fireEvent.mouseDown(option('Apple'))
    fireEvent.mouseDown(box())
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('closes when the box loses focus', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    await open()
    fireEvent.blur(box())
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})

describe('Select keys while closed', () => {
  it.each(['{ArrowDown}', '{Enter}', ' '])('opens on %s, on the chosen option', async (key) => {
    render(<Select aria-label="Fruit" options={FRUIT} defaultValue="cherry" />)
    box().focus()
    await userEvent.keyboard(key)
    expect(box()).toHaveAttribute('aria-activedescendant', option('Cherry').id)
  })

  it('opens on the first enabled option when none is chosen', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    box().focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(box()).toHaveAttribute('aria-activedescendant', option('Apple').id)
  })

  it('opens on the first when the chosen option is disabled', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} defaultValue="blueberry" />)
    box().focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(box()).toHaveAttribute('aria-activedescendant', option('Apple').id)
  })

  it('opens on the last with ArrowUp and End, and on the first with Home', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    box().focus()
    await userEvent.keyboard('{ArrowUp}')
    expect(box()).toHaveAttribute('aria-activedescendant', option('Cherry').id)
    await userEvent.keyboard('{Escape}')
    await userEvent.keyboard('{End}')
    expect(box()).toHaveAttribute('aria-activedescendant', option('Cherry').id)
    await userEvent.keyboard('{Escape}')
    await userEvent.keyboard('{Home}')
    expect(box()).toHaveAttribute('aria-activedescendant', option('Apple').id)
  })

  it('opens on the option that starts with the letter typed', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    box().focus()
    await userEvent.keyboard('c')
    expect(box()).toHaveAttribute('aria-activedescendant', option('Cherry').id)
  })

  it('ignores a letter nothing starts with, and a shortcut', async () => {
    render(<Select aria-label="Fruit" options={FRUIT} />)
    box().focus()
    await userEvent.keyboard('z')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.keyboard('{Control>}c{/Control}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.keyboard('{F2}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})

describe('Select keys while open', () => {
  const opened = async (props: Partial<Parameters<typeof Select>[0]> = {}) => {
    render(<Select aria-label="Fruit" options={FRUIT} {...props} />)
    box().focus()
    await userEvent.keyboard('{ArrowDown}')
  }
  const current = () => box().getAttribute('aria-activedescendant')

  it('moves down and up, passing over a disabled option, and stops at the ends', async () => {
    await opened()
    await userEvent.keyboard('{ArrowDown}')
    expect(current()).toBe(option('Banana').id)
    await userEvent.keyboard('{ArrowDown}')
    expect(current()).toBe(option('Cherry').id)
    await userEvent.keyboard('{ArrowDown}')
    expect(current()).toBe(option('Cherry').id)
    await userEvent.keyboard('{ArrowUp}')
    expect(current()).toBe(option('Banana').id)
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(current()).toBe(option('Apple').id)
  })

  it('jumps to the first and last with Home and End', async () => {
    await opened()
    await userEvent.keyboard('{End}')
    expect(current()).toBe(option('Cherry').id)
    await userEvent.keyboard('{Home}')
    expect(current()).toBe(option('Apple').id)
  })

  it('chooses the highlighted option with Enter or Space', async () => {
    const onChange = vi.fn()
    await opened({ onValueChange: onChange })
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('banana')
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{ArrowDown} ')
    expect(onChange).toHaveBeenLastCalledWith('cherry')
  })

  it('chooses with Alt+ArrowUp, and just closes when nothing is highlighted', async () => {
    const onChange = vi.fn()
    await opened({ onValueChange: onChange })
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    expect(onChange).toHaveBeenCalledWith('apple')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('leaves Alt+ArrowDown alone', async () => {
    await opened()
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(current()).toBe(option('Apple').id)
  })

  it('closes on Escape and on Tab', async () => {
    await opened()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{Tab}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('has nothing to highlight in an empty list, so Enter only closes it', async () => {
    render(<Select aria-label="Fruit" options={[]} />)
    box().focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(box()).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.keyboard('{ArrowDown}{Alt>}{ArrowUp}{/Alt}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('reaches the list’s own action by keyboard', async () => {
    const onSelect = vi.fn()
    await opened({ listAction: { label: 'Import', onSelect } })
    await userEvent.keyboard('{End}{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('jumps to the option that starts with what is typed, and keeps the list open', async () => {
    await opened()
    await userEvent.keyboard('c')
    expect(current()).toBe(option('Cherry').id)
    await userEvent.keyboard('z')
    expect(current()).toBe(option('Cherry').id)
  })
})

describe('Select type-ahead', () => {
  const start = (options = FRUIT) => {
    render(<Select aria-label="Fruit" options={options} />)
    box().focus()
  }
  const current = () => box().getAttribute('aria-activedescendant')

  it('cycles through the options that start with a letter pressed again', async () => {
    start([
      { value: 1, label: 'Banana' },
      { value: 2, label: 'Blackberry' },
      { value: 3, label: 'Cherry' },
    ])
    await userEvent.keyboard('b')
    expect(current()).toBe(option('Banana').id)
    await userEvent.keyboard('b')
    expect(current()).toBe(option('Blackberry').id)
    await userEvent.keyboard('b')
    expect(current()).toBe(option('Banana').id)
  })

  it('matches several letters typed together', async () => {
    start([
      { value: 1, label: 'Banana' },
      { value: 2, label: 'Blackberry' },
    ])
    await userEvent.keyboard('bl')
    expect(current()).toBe(option('Blackberry').id)
  })

  it('starts again after half a second', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    start([
      { value: 1, label: 'Banana' },
      { value: 2, label: 'Blackberry' },
      { value: 3, label: 'Cherry' },
    ])
    await userEvent.keyboard('b')
    vi.setSystemTime(Date.now() + 600)
    await userEvent.keyboard('c')
    expect(current()).toBe(option('Cherry').id)
  })

  it('takes a space as part of what is being typed', async () => {
    start([
      { value: 1, label: 'Red apple' },
      { value: 2, label: 'Red grape' },
    ])
    await userEvent.keyboard('red g')
    expect(current()).toBe(option('Red grape').id)
  })

  it('matches by textValue when the label is not text, or by value as a last resort', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    start([
      { value: 'x1', label: <b>Bold</b>, textValue: 'zebra' },
      { value: 'yak', label: <i>Italic</i> },
      { value: 'n', label: 12 },
    ])
    const later = () => vi.setSystemTime(Date.now() + 600)
    await userEvent.keyboard('z')
    expect(current()).toBe(screen.getAllByRole('option')[0].id)
    await userEvent.keyboard('{Escape}')
    later()
    await userEvent.keyboard('y')
    expect(current()).toBe(screen.getAllByRole('option')[1].id)
    await userEvent.keyboard('{Escape}')
    later()
    await userEvent.keyboard('1')
    expect(current()).toBe(screen.getAllByRole('option')[2].id)
  })
})

describe('Select placement', () => {
  const rect = (top: number, bottom: number) =>
    ({
      left: 100,
      right: 300,
      top,
      bottom,
      width: 200,
      height: bottom - top,
      x: 100,
      y: top,
    }) as DOMRect

  function show(anchor: DOMRect) {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'combobox' ? anchor : rect(0, 0)
    })
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(300)
    render(<Select aria-label="Fruit" options={FRUIT} />)
    return userEvent.click(box())
  }
  const panel = () => list().parentElement!

  it('opens below the box when there is room', async () => {
    await show(rect(100, 136))
    expect(panel()).toHaveStyle({ top: '140px', left: '100px', visibility: 'visible' })
    expect(panel().style.bottom).toBe('')
  })

  it('opens above when there is more room there', async () => {
    await show(rect(700, 736))
    expect(panel().style.bottom).toBe('72px')
    expect(panel().style.top).toBe('')
  })

  it('places itself again when the window is resized or scrolled', async () => {
    await show(rect(100, 136))
    fireEvent(window, new Event('resize'))
    fireEvent.scroll(document)
    expect(panel()).toHaveStyle({ top: '140px' })
  })
})
