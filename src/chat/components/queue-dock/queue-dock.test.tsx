import { createRef } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import type { ChainControls, QueuedMessage } from '../../engine/types'
import { QueueDock } from './queue-dock'
import type { QueueDockHandle, QueueDockProps } from './types'

const msgs = (n: number): QueuedMessage[] =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1, text: `Question ${i + 1}` }))
const chain = (state: ChainControls['state']): ChainControls => ({
  state,
  start: vi.fn(),
  add: vi.fn(),
  run: vi.fn(),
  cancel: vi.fn(),
})

function setup(props: Partial<QueueDockProps> & { compact?: boolean } = {}) {
  const { compact, ...rest } = props
  const handlers = {
    onSendNow: vi.fn(),
    onEdit: vi.fn(),
    onEditing: vi.fn(),
    onMove: vi.fn(),
    onRemove: vi.fn(),
    onHold: vi.fn(),
    onResume: vi.fn(),
    onClear: vi.fn(),
  }
  const ref = createRef<QueueDockHandle>()
  const ui = (p: Partial<QueueDockProps> = {}) => {
    const dock = (
      <QueueDock items={msgs(2)} held={false} busy {...handlers} {...rest} {...p} ref={ref} />
    )
    return compact ? <UiSizeProvider value="compact">{dock}</UiSizeProvider> : dock
  }
  const view = render(ui())
  return {
    ...handlers,
    ref,
    ...view,
    rerenderWith: (p: Partial<QueueDockProps>) => view.rerender(ui(p)),
  }
}
const rows = () =>
  within(screen.getByRole('list', { name: 'Queued messages', hidden: true })).queryAllByRole(
    'listitem',
  )

describe('QueueDock header', () => {
  it('shows nothing for an empty queue', () => {
    const { container } = setup({ items: [] })
    expect(container).toBeEmptyDOMElement()
  })

  it('says how many are queued', () => {
    setup()
    expect(screen.getByRole('status')).toHaveTextContent('In the queue')
    expect(screen.getByRole('status')).toHaveTextContent('2')
  })

  it('shortens its heading in the compact size, and uses icons for its buttons', () => {
    setup({ compact: true })
    expect(screen.getByRole('status')).toHaveTextContent('In queue')
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument()
  })

  it('pauses, and clears', async () => {
    const { onHold, onClear } = setup()
    await userEvent.click(screen.getByRole('button', { name: /Pause/ }))
    await userEvent.click(screen.getByRole('button', { name: /Clear all/ }))
    expect(onHold).toHaveBeenCalledTimes(1)
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it('says it is paused, and offers to resume', async () => {
    const { onResume } = setup({ held: true })
    expect(screen.getByRole('status')).toHaveTextContent('Paused')
    expect(screen.getByRole('status')).toHaveTextContent('Nothing sends until you resume')
    await userEvent.click(screen.getByRole('button', { name: /Resume/ }))
    expect(onResume).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /Pause/ })).not.toBeInTheDocument()
  })

  it('keeps the pause note for a screen reader alone in the compact size', () => {
    setup({ held: true, compact: true })
    expect(screen.getByText('Nothing sends until you resume')).toHaveClass('sr-only')
    expect(screen.getByRole('button', { name: 'Resume' })).toHaveClass('bg-brand-solid')
  })

  it('has no Clear all with nothing to clear', () => {
    setup({ items: [], chain: chain({ phase: 'planning' }) })
    expect(screen.queryByRole('button', { name: /Clear all/ })).not.toBeInTheDocument()
  })
})

describe('QueueDock rows', () => {
  it('names a message that has only files by its file names', () => {
    const file = new File(['q3'], 'q3.pdf')
    setup({ items: [{ id: 1, text: '', attachments: [{ name: file.name, file }] }] })
    expect(rows()[0]).toHaveAccessibleName('Queued message 1 of 1: q3.pdf')
  })

  it('tells its host which message is open in the editor, and when none is', async () => {
    const { onEditing } = setup({ items: msgs(3) })
    await userEvent.click(screen.getByText('Question 2'))
    expect(onEditing).toHaveBeenLastCalledWith(2)
    await userEvent.keyboard('{Escape}')
    expect(onEditing).toHaveBeenLastCalledWith(null)
  })

  it('shows three rows, and a count of the rest that opens them all', async () => {
    setup({ items: msgs(5) })
    expect(rows()).toHaveLength(3)
    await userEvent.click(screen.getByRole('button', { name: '2 more queued' }))
    expect(rows()).toHaveLength(5)
    expect(screen.queryByRole('button', { name: /more queued/ })).not.toBeInTheDocument()
  })

  it('folds to the message that runs next, and unfolds from the count or the toggle', async () => {
    setup({ items: msgs(3) })
    const toggle = screen.getByRole('button', { name: 'Minimize the next message' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(toggle)
    expect(rows()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Expand the queue' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    await userEvent.click(screen.getByRole('button', { name: '2 more queued' }))
    expect(rows()).toHaveLength(3)
    await userEvent.click(screen.getByRole('button', { name: 'Minimize the next message' }))
    await userEvent.click(screen.getByRole('button', { name: 'Expand the queue' }))
    expect(rows()).toHaveLength(3)
  })

  it('passes what is done to a row up to its owner', async () => {
    const { onRemove, onSendNow } = setup()
    await userEvent.click(screen.getByRole('button', { name: /Send message 1 now/ }))
    expect(onSendNow).toHaveBeenCalledWith(1)
    await userEvent.click(screen.getByRole('button', { name: 'Remove queued message 2' }))
    expect(onRemove).toHaveBeenCalledWith(2)
  })

  it('walks from row to row with the arrows', () => {
    setup()
    const [first, second] = rows()
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(second).toHaveFocus()
    fireEvent.keyDown(second, { key: 'ArrowDown' })
    expect(second).toHaveFocus()
    fireEvent.keyDown(second, { key: 'ArrowUp' })
    expect(first).toHaveFocus()
  })

  it('hands focus to the last row on request', () => {
    const { ref } = setup()
    act(() => ref.current!.focusLast())
    expect(rows()[1]).toHaveFocus()
  })

  it('has nothing to focus on request when it is empty', () => {
    const { ref } = setup({ items: [], chain: chain({ phase: 'planning' }) })
    expect(() => act(() => ref.current!.focusLast())).not.toThrow()
  })

  it('gives focus to the first row when the one you stood on is removed', () => {
    const { rerenderWith } = setup({ items: msgs(3) })
    rows()[2].focus()
    expect(rows()[2]).toHaveFocus()
    ;(document.activeElement as HTMLElement).blur()
    expect(document.body).toHaveFocus()
    rerenderWith({ items: msgs(2) })
    expect(rows()[0]).toHaveFocus()
  })

  it('leaves focus where it is when it is not lost', () => {
    const { rerenderWith } = setup({ items: msgs(3) })
    screen.getByRole('button', { name: 'Pause' }).focus()
    rerenderWith({ items: msgs(2) })
    expect(screen.getByRole('button', { name: 'Pause' })).toHaveFocus()
  })
})

describe('QueueDock draft', () => {
  const ghost = () => document.querySelector('p[aria-hidden]')

  it('shows where the draft will land, with its place in line', () => {
    setup({ draft: '  Next thing  ' })
    expect(ghost()).toHaveTextContent('Next thing')
    expect(ghost()).toHaveTextContent('3rd · on Enter')
  })

  it.each([
    [0, '1st'],
    [1, '2nd'],
    [2, '3rd'],
    [3, '4th'],
    [10, '11th'],
    [11, '12th'],
    [12, '13th'],
    [20, '21st'],
    [21, '22nd'],
    [22, '23rd'],
  ])('puts it after %i queued as the %s', (n, place) => {
    setup({ items: msgs(n || 1).slice(0, n || 1), draft: 'x' })
    const count = n || 1
    expect(ghost()).toHaveTextContent(count === n ? place : '2nd')
  })

  it('leaves out the key hint in the compact size', () => {
    setup({ draft: 'x', compact: true })
    expect(ghost()).not.toHaveTextContent('on Enter')
  })

  it('shows nothing for an empty or blank draft, or while folded', async () => {
    const { rerenderWith } = setup({ draft: '   ' })
    expect(ghost()).toBeNull()
    rerenderWith({ draft: 'x' })
    expect(ghost()).not.toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Minimize the next message' }))
    expect(ghost()).toBeNull()
  })
})

describe('QueueDock chain', () => {
  it('says a queue is being built, with nothing to pause', () => {
    setup({ items: [], chain: chain({ phase: 'planning' }) })
    expect(screen.getByRole('status')).toHaveTextContent('Building a queue')
    expect(screen.getByRole('status')).toHaveTextContent('Nothing runs until you start it')
    expect(screen.queryByRole('button', { name: /Pause|Resume/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Type a question below and press Enter/)).toBeInTheDocument()
  })

  it('shortens that in the compact size', () => {
    setup({ items: msgs(1), chain: chain({ phase: 'planning' }), compact: true })
    expect(screen.getByRole('status')).toHaveTextContent('Building')
    expect(screen.getByRole('status')).not.toHaveTextContent('Building a queue')
    expect(screen.getByRole('button', { name: 'Run the queue' })).toBeInTheDocument()
  })

  it('runs the queue once it has a question, and stops building', async () => {
    const c = chain({ phase: 'planning' })
    const { rerenderWith } = setup({ items: [], chain: c })
    expect(screen.getByRole('button', { name: /Run queue/ })).toBeDisabled()
    rerenderWith({ items: msgs(1), chain: c })
    await userEvent.click(screen.getByRole('button', { name: /Run queue/ }))
    expect(c.run).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: /Stop building/ }))
    expect(c.cancel).toHaveBeenCalledTimes(1)
  })

  it('does not call a held queue paused while it is being built', () => {
    setup({ items: msgs(2), held: true, chain: chain({ phase: 'planning' }) })
    expect(screen.getByRole('status')).not.toHaveTextContent('Paused')
  })

  it('shows how far a running chain has got, with a bar', () => {
    setup({ items: msgs(2), chain: chain({ phase: 'running', total: 5 }) })
    expect(screen.getByRole('status')).toHaveTextContent('Running')
    expect(screen.getByRole('status')).toHaveTextContent('3 of 5')
    const bar = screen.getByRole('progressbar', { name: 'Queue progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '3')
    expect(bar).toHaveAttribute('aria-valuemax', '5')
  })

  it('keeps the step between one and the total, and drops the bar in the compact size', () => {
    const { rerenderWith } = setup({ items: msgs(9), chain: chain({ phase: 'running', total: 5 }) })
    expect(screen.getByRole('status')).toHaveTextContent('1 of 5')
    rerenderWith({ items: msgs(1), chain: chain({ phase: 'running', total: 5 }) })
    expect(screen.getByRole('status')).toHaveTextContent('4 of 5')
  })

  it('has no bar in the compact size', () => {
    setup({ items: msgs(2), chain: chain({ phase: 'running', total: 5 }), compact: true })
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('stays on screen while a chain runs, even with the last question sent', () => {
    setup({ items: [], chain: chain({ phase: 'running', total: 3 }) })
    expect(screen.getByRole('status')).toHaveTextContent('3 of 3')
  })

  describe('simple', () => {
    const simple = (props: Partial<QueueDockProps> = {}) =>
      setup({ queueStyle: 'simple', onPull: vi.fn(), ...props })

    it('is an Up next strip with a count and the one hint', () => {
      simple()
      expect(screen.getByRole('status')).toHaveTextContent('Up next')
      expect(screen.getByRole('status')).toHaveTextContent('2')
      expect(screen.getByText('Click a message to edit it')).toBeInTheDocument()
    })

    it('leaves out pause, minimize, clear all and the draft preview', () => {
      simple({ draft: 'Something I am typing' })
      for (const name of [/pause/i, /minimize/i, /clear all/i]) {
        expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
      }
      expect(screen.queryByText('Something I am typing')).not.toBeInTheDocument()
    })

    it('says Stopped and offers Clear and Send them when held', async () => {
      const { onClear, onResume } = simple({ held: true })
      expect(screen.getByRole('status')).toHaveTextContent('Stopped')
      expect(screen.getByRole('status')).toHaveTextContent('waiting')
      expect(screen.queryByText('Click a message to edit it')).not.toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
      expect(onClear).toHaveBeenCalledTimes(1)
      await userEvent.click(screen.getByRole('button', { name: 'Send them' }))
      expect(onResume).toHaveBeenCalledTimes(1)
    })

    it('shows three rows, then counts the rest', () => {
      simple({ items: msgs(5) })
      expect(rows()).toHaveLength(3)
      expect(screen.getByRole('button', { name: '2 more queued' })).toBeInTheDocument()
    })

    it('takes a click on a message to onPull', async () => {
      const onPull = vi.fn()
      simple({ onPull })
      await userEvent.click(screen.getByText('Question 2'))
      expect(onPull).toHaveBeenCalledWith(2)
    })
  })
})
