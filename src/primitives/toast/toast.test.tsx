import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toast } from './toast'
import { useToast } from './use-toast'

afterEach(() => {
  vi.useRealTimers()
})

describe('Toast', () => {
  it('keeps the live region when there is nothing to say, with no action', () => {
    for (const placement of ['corner', 'bottom'] as const) {
      render(<Toast placement={placement} action={{ label: 'Undo', onClick: () => {} }} />)
      expect(screen.getByRole('status').textContent).toBe('')
      expect(screen.queryByRole('button')).toBeNull()
      cleanup()
    }
  })
})

describe('useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('shows a message for its duration, and a new one starts the clock again', () => {
    const { result } = renderHook(() => useToast(1000))
    act(() => result.current.show('one'))
    act(() => vi.advanceTimersByTime(900))
    act(() => result.current.show('two'))
    act(() => vi.advanceTimersByTime(900))
    expect(result.current.message).toBe('two')
    act(() => vi.advanceTimersByTime(100))
    expect(result.current.message).toBeNull()
  })

  it('can be dismissed early', () => {
    const { result } = renderHook(() => useToast<{ text: string }>(1000))
    act(() => result.current.show({ text: 'Chat deleted' }))
    act(() => result.current.dismiss())
    expect(result.current.message).toBeNull()
  })
})
