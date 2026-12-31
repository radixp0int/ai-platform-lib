import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from '../../primitives/toast'
import { RefreshButton } from './refresh-button'

const button = () => screen.getByRole('button', { name: 'Refresh' })

/** A promise the test settles by hand. */
function deferred() {
  let resolve!: (value?: unknown) => void
  let reject!: (error: unknown) => void
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

describe('RefreshButton', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('is busy, not disabled, until the promise settles, and runs once', async () => {
    const work = deferred()
    const onRefresh = vi.fn(() => work.promise)
    const onRefreshSuccess = vi.fn()
    render(<RefreshButton onRefresh={onRefresh} onRefreshSuccess={onRefreshSuccess} />)
    await userEvent.click(button())
    expect(button()).toHaveAttribute('aria-disabled', 'true')
    expect(button()).toBeEnabled()
    expect(button()).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Refreshing…')
    await userEvent.click(button())
    expect(onRefresh).toHaveBeenCalledTimes(1)
    work.resolve()
    await vi.waitFor(() => expect(button()).toHaveAttribute('data-phase', 'done'))
    expect(screen.getByRole('status')).toHaveTextContent('Updated')
    expect(onRefreshSuccess).toHaveBeenCalledTimes(1)
  })

  it('a rejection shows the cross and raises one error toast', async () => {
    const error = vi.spyOn(toast, 'error')
    render(<RefreshButton onRefresh={() => Promise.reject(new Error('down'))} />)
    await userEvent.click(button())
    expect(button()).toHaveAttribute('data-phase', 'failed')
    expect(error).toHaveBeenCalledWith('Couldn’t refresh')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('takes a resolved isError, as refetch gives, for a failure, and onRefreshError replaces the toast', async () => {
    const toasted = vi.spyOn(toast, 'error')
    const onRefreshError = vi.fn()
    const down = new Error('down')
    render(
      <RefreshButton
        onRefresh={() => Promise.resolve({ isError: true, error: down })}
        onRefreshError={onRefreshError}
      />,
    )
    await userEvent.click(button())
    expect(onRefreshError).toHaveBeenCalledWith(down)
    expect(toasted).not.toHaveBeenCalled()
  })

  it('shows no outcome for work that returns nothing', async () => {
    const onRefresh = vi.fn()
    render(<RefreshButton onRefresh={onRefresh} />)
    await userEvent.click(button())
    expect(onRefresh).toHaveBeenCalled()
    expect(button()).toHaveAttribute('data-phase', 'idle')
  })
})

describe('RefreshButton outcomes', () => {
  it('takes an onRefresh that throws for a failure', async () => {
    const onRefreshError = vi.fn()
    const down = new Error('down')
    render(
      <RefreshButton
        onRefresh={() => {
          throw down
        }}
        onRefreshError={onRefreshError}
      />,
    )
    await userEvent.click(button())
    expect(onRefreshError).toHaveBeenCalledWith(down)
    expect(button()).toHaveAttribute('data-phase', 'failed')
  })

  it('puts the arrow back a while after the outcome', async () => {
    vi.useFakeTimers()
    render(<RefreshButton onRefresh={() => Promise.resolve()} />)
    await act(async () => {
      fireEvent.click(button())
    })
    expect(button()).toHaveAttribute('data-phase', 'done')
    act(() => vi.advanceTimersByTime(10_000))
    expect(button()).toHaveAttribute('data-phase', 'idle')
    vi.useRealTimers()
  })
})

describe('RefreshButton when another fetch takes over', () => {
  it('claims no success for a result that is still fetching', async () => {
    const onRefreshSuccess = vi.fn()
    render(
      <RefreshButton
        onRefresh={() => Promise.resolve({ isFetching: true })}
        onRefreshSuccess={onRefreshSuccess}
      />,
    )
    await userEvent.click(button())
    expect(button()).toHaveAttribute('data-phase', 'idle')
    expect(onRefreshSuccess).not.toHaveBeenCalled()
  })
})
