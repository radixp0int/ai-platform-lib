import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useHostTheme } from './useHostTheme'

type Listener = () => void
let prefersDark = false
let listeners: Set<Listener>

beforeEach(() => {
  prefersDark = false
  listeners = new Set()
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return prefersDark
    },
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  }))
  document.documentElement.className = ''
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.className = ''
})

describe('useHostTheme', () => {
  it('is dark or light as it is told', () => {
    expect(renderHook(() => useHostTheme('dark')).result.current).toBe(true)
    expect(renderHook(() => useHostTheme('light')).result.current).toBe(false)
  })

  it('follows a change of the mode it is given', () => {
    const { result, rerender } = renderHook(({ mode }) => useHostTheme(mode), {
      initialProps: { mode: 'light' as 'light' | 'dark' | 'auto' },
    })
    expect(result.current).toBe(false)
    rerender({ mode: 'dark' })
    expect(result.current).toBe(true)
  })

  it('in auto, takes a dark class on the page as dark, and a light one as light', () => {
    document.documentElement.classList.add('dark')
    expect(renderHook(() => useHostTheme('auto')).result.current).toBe(true)
    document.documentElement.className = 'light'
    prefersDark = true
    expect(renderHook(() => useHostTheme('auto')).result.current).toBe(false)
  })

  it('in auto, falls back to what the system prefers', () => {
    prefersDark = true
    expect(renderHook(() => useHostTheme('auto')).result.current).toBe(true)
    prefersDark = false
    expect(renderHook(() => useHostTheme('auto')).result.current).toBe(false)
  })

  it('in auto, follows the page when its class changes', async () => {
    const { result } = renderHook(() => useHostTheme('auto'))
    expect(result.current).toBe(false)
    act(() => document.documentElement.classList.add('dark'))
    await waitFor(() => expect(result.current).toBe(true))
  })

  it('in auto, follows the system when its preference changes', () => {
    const { result } = renderHook(() => useHostTheme('auto'))
    prefersDark = true
    act(() => listeners.forEach((l) => l()))
    expect(result.current).toBe(true)
  })

  it('stops listening when it goes away, or when the mode is no longer auto', () => {
    const { unmount, rerender } = renderHook(({ mode }) => useHostTheme(mode), {
      initialProps: { mode: 'auto' as 'dark' | 'auto' },
    })
    expect(listeners.size).toBe(1)
    rerender({ mode: 'dark' })
    expect(listeners.size).toBe(0)
    rerender({ mode: 'auto' })
    expect(listeners.size).toBe(1)
    unmount()
    expect(listeners.size).toBe(0)
  })
})
