import { fireEvent, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { queue, suggestions } from '../../fixtures/chat'
import { QueuedComposer } from './queued-composer'
import type { QueuedComposerProps } from './types'
import { useFollowedThread } from './use-followed-thread'

const scrollToBottom = vi.hoisted(() => vi.fn<() => void>())

vi.mock('../../../hooks/useStickToBottom', () => ({
  useStickToBottom: () => ({ scrollToBottom }),
}))

function props(over: Partial<QueuedComposerProps> = {}): QueuedComposerProps {
  return {
    busy: false,
    queue: [],
    held: false,
    onSubmit: vi.fn(),
    onStop: vi.fn(),
    onSendNow: vi.fn(),
    onSendQueuedNow: vi.fn(),
    onEditQueued: vi.fn(),
    onMoveQueued: vi.fn(),
    onRemoveQueued: vi.fn(),
    onHold: vi.fn(),
    onResume: vi.fn(),
    onClearQueue: vi.fn(),
    chain: { state: null, start: vi.fn(), add: vi.fn(), run: vi.fn(), cancel: vi.fn() },
    suggestions,
    typeaheadStorageKey: 'composer-typeahead:test',
    ...over,
  }
}

const box = () => screen.getByRole('textbox')
const dock = () => screen.queryByRole('list', { name: 'Queued messages' })
const queueButton = () => screen.queryByRole('button', { name: /queue/i })
const sparkle = () => screen.queryByRole('button', { name: /suggested questions/i })

describe('QueuedComposer', () => {
  it('holds its send while disabled, and still takes a draft', async () => {
    const given = props({ disabled: true })
    render(<QueuedComposer {...given} />)
    await userEvent.type(box(), 'later{Enter}')
    expect(box()).toHaveValue('later')
    expect(given.onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
  })

  it('holds the send of the opening composer too', async () => {
    const given = props({ disabled: true })
    render(<QueuedComposer {...given} opening={{}} />)
    await userEvent.type(box(), 'first{Enter}')
    expect(given.onSubmit).not.toHaveBeenCalled()
  })

  it('sends again once it is no longer disabled', async () => {
    const given = props({ disabled: true })
    const { rerender } = render(<QueuedComposer {...given} />)
    await userEvent.type(box(), 'later')
    rerender(<QueuedComposer {...given} disabled={false} />)
    await userEvent.keyboard('{Enter}')
    expect(given.onSubmit).toHaveBeenCalledExactlyOnceWith('later')
  })

  it('sends on Enter, and sends now on Ctrl+Enter while an answer runs', async () => {
    const given = props({ busy: true })
    render(<QueuedComposer {...given} />)
    await userEvent.type(box(), 'later{Enter}')
    expect(given.onSubmit).toHaveBeenCalledExactlyOnceWith('later')
    await userEvent.type(box(), 'right now')
    fireEvent.keyDown(box(), { key: 'Enter', ctrlKey: true })
    expect(given.onSendNow).toHaveBeenCalledExactlyOnceWith('right now')
  })

  it('shows the draft in the queue and reaches into it with Up', async () => {
    render(<QueuedComposer {...props({ busy: true, queue })} />)
    await userEvent.click(box())
    await userEvent.keyboard('{ArrowUp}')
    expect(document.activeElement).toHaveAccessibleName(/^Queued message 3 of 3/)
    await userEvent.type(box(), 'one more')
    expect(screen.getByText('4th · on Enter')).toBeInTheDocument()
  })

  it('hides the builder in simple queuing', () => {
    render(<QueuedComposer {...props()} />)
    expect(queueButton()).not.toBeInTheDocument()
  })

  it('offers no chain when the queue is switched off', () => {
    render(<QueuedComposer {...props({ features: { queue: false, queueBuilder: true } })} />)
    expect(queueButton()).not.toBeInTheDocument()
    expect(sparkle()).toBeInTheDocument()
  })

  it('offers no sparkle menu when suggestions are switched off', () => {
    render(<QueuedComposer {...props({ features: { suggestions: false, queueBuilder: true } })} />)
    expect(sparkle()).not.toBeInTheDocument()
    expect(queueButton()).toBeInTheDocument()
  })

  it('stands alone before the first message: no queue, chain or sparkle menu', () => {
    render(<QueuedComposer {...props({ queue, opening: {} })} />)
    expect(box()).toBeInTheDocument()
    expect(dock()).not.toBeInTheDocument()
    expect(queueButton()).not.toBeInTheDocument()
    expect(sparkle()).not.toBeInTheDocument()
  })
})

describe('useFollowedThread', () => {
  it.each([
    ['onSubmit', (controls: QueuedComposerProps) => controls.onSubmit('a')],
    ['onSendNow', (controls: QueuedComposerProps) => controls.onSendNow('a')],
    ['chain.run', (controls: QueuedComposerProps) => controls.chain.run()],
  ])('%s runs, then brings the question into view', (name, call) => {
    const order: string[] = []
    scrollToBottom.mockImplementation(() => order.push('scroll'))
    const given = props({
      onSubmit: () => order.push('onSubmit'),
      onSendNow: () => order.push('onSendNow'),
      chain: { ...props().chain, run: () => order.push('chain.run') },
    })
    const { result } = renderHook(() => useFollowedThread(given))
    call(result.current.controls)
    expect(order).toEqual([name, 'scroll'])
  })
})

describe('QueuedComposer, your own words', () => {
  it('hands its labels to the composer, on the opening page and docked', () => {
    const labels = { placeholder: 'Ask about your contracts…' }
    const { rerender } = render(<QueuedComposer {...props({ labels })} opening={{}} />)
    expect(box()).toHaveAttribute('placeholder', 'Ask about your contracts…')
    rerender(<QueuedComposer {...props({ labels })} />)
    expect(box()).toHaveAttribute('placeholder', 'Ask about your contracts…')
  })

  it('hands its suggestion wording to the sparkle menu', async () => {
    render(<QueuedComposer {...props({ suggestionsLabels: { menuName: 'Things to try' } })} />)
    await userEvent.click(screen.getByRole('button', { name: /suggested questions/i }))
    expect(screen.getByRole('dialog', { name: 'Things to try' })).toBeInTheDocument()
  })
})
