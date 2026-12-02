import { act, fireEvent, renderHook } from '@testing-library/react'
import type { PointerEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useResizablePanel } from './useResizablePanel'

afterEach(() => {
  localStorage.clear()
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
})

const down = () => ({ preventDefault: vi.fn() }) as unknown as PointerEvent
const move = (clientX: number) =>
  act(() => {
    fireEvent(window, new MouseEvent('pointermove', { clientX }))
  })
const up = () =>
  act(() => {
    fireEvent(window, new MouseEvent('pointerup'))
  })

describe('useResizablePanel', () => {
  it('starts at the width it is given', () => {
    const { result } = renderHook(() => useResizablePanel({ initial: 320 }))
    expect(result.current.width).toBe(320)
    expect(result.current.dragging).toBe(false)
  })

  it('starts from the stored width when there is one', () => {
    localStorage.setItem('panel', '410')
    const { result } = renderHook(() => useResizablePanel({ initial: 320, storageKey: 'panel' }))
    expect(result.current.width).toBe(410)
  })

  it('ignores a stored width that is not a positive number', () => {
    for (const bad of ['', 'wide', '0', '-5']) {
      localStorage.setItem('panel', bad)
      const { result } = renderHook(() => useResizablePanel({ initial: 320, storageKey: 'panel' }))
      expect(result.current.width).toBe(320)
    }
  })

  it('follows the pointer while dragging, and shows the resize cursor', () => {
    const { result } = renderHook(() => useResizablePanel({ initial: 320 }))
    const event = down()
    act(() => result.current.startResize(event, (x) => 1000 - x))
    expect(event.preventDefault).toHaveBeenCalled()
    expect(result.current.dragging).toBe(true)
    expect(document.body.style.cursor).toBe('col-resize')
    expect(document.body.style.userSelect).toBe('none')

    move(700)
    expect(result.current.width).toBe(300)
    move(600)
    expect(result.current.width).toBe(400)
  })

  it('lets go on pointer up: restores the body, stops following and stores the width', () => {
    document.body.style.cursor = 'wait'
    const { result } = renderHook(() => useResizablePanel({ initial: 320, storageKey: 'panel' }))
    act(() => result.current.startResize(down(), (x) => x))
    move(500)
    up()

    expect(result.current.dragging).toBe(false)
    expect(document.body.style.cursor).toBe('wait')
    expect(document.body.style.userSelect).toBe('')
    expect(localStorage.getItem('panel')).toBe('500')
    move(900)
    expect(result.current.width).toBe(500)
  })

  it('stores nothing without a key', () => {
    const { result } = renderHook(() => useResizablePanel({ initial: 320 }))
    act(() => result.current.startResize(down(), (x) => x))
    move(500)
    up()
    expect(localStorage.length).toBe(0)
  })
})
