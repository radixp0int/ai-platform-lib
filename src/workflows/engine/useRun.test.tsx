import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useRun } from './useRun'
import type { RunEvent, RunSource } from './types'

function source() {
  let listener: (event: RunEvent) => void = () => {}
  const unsubscribe = vi.fn()
  const src: RunSource = {
    subscribe: vi.fn((next) => {
      listener = next
      return unsubscribe
    }),
    start: vi.fn(),
    decide: vi.fn(),
    control: vi.fn(),
    variants: [{ id: 'onboarding', label: 'Variant one', blurb: 'The first.' }],
  }
  return { src, unsubscribe, emit: (event: RunEvent) => act(() => listener(event)) }
}

describe('useRun', () => {
  it('starts idle, with the source’s variants', () => {
    const { src } = source()
    const { result } = renderHook(() => useRun(src))
    expect(result.current.phase).toBe('idle')
    expect(result.current.variants).toBe(src.variants)
    expect(src.subscribe).toHaveBeenCalledOnce()
  })

  it('hands start and control straight to the source', () => {
    const { src } = source()
    const { result } = renderHook(() => useRun(src))
    result.current.start('onboarding', { ticket: '42' })
    result.current.control('pause' as never)
    expect(src.start).toHaveBeenCalledWith('onboarding', { ticket: '42' })
    expect(src.control).toHaveBeenCalledWith('pause')
  })

  it('marks the step busy, then lets the source decide', () => {
    const { src } = source()
    const { result } = renderHook(() => useRun(src))
    act(() => result.current.decide('s1', 'approve' as never, 'ok'))
    expect(result.current.busyStepId).toBe('s1')
    expect(src.decide).toHaveBeenCalledWith('s1', 'approve', 'ok')
  })

  it('unsubscribes on unmount', () => {
    const { src, unsubscribe } = source()
    renderHook(() => useRun(src)).unmount()
    expect(unsubscribe).toHaveBeenCalledOnce()
  })
})
