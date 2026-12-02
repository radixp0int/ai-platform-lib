import { act, fireEvent, renderHook } from '@testing-library/react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useResizableWidth } from './useResizableWidth'

afterEach(() => {
  localStorage.clear()
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
})

const options = { initial: 260, min: 200, max: 400 }
const key = (name: string) =>
  ({ key: name, preventDefault: vi.fn() }) as unknown as KeyboardEvent & {
    preventDefault: ReturnType<typeof vi.fn>
  }
const down = () => ({ preventDefault: vi.fn() }) as unknown as PointerEvent
const move = (clientX: number) =>
  act(() => {
    fireEvent(window, new MouseEvent('pointermove', { clientX }))
  })
const up = () =>
  act(() => {
    fireEvent(window, new MouseEvent('pointerup'))
  })

describe('useResizableWidth', () => {
  it('starts at the initial width', () => {
    const { result } = renderHook(() => useResizableWidth(options))
    expect(result.current.width).toBe(260)
  })

  it('starts from the stored width, kept inside its limits', () => {
    localStorage.setItem('side', '350')
    expect(
      renderHook(() => useResizableWidth({ ...options, storageKey: 'side' })).result.current.width,
    ).toBe(350)
    localStorage.setItem('side', '900')
    expect(
      renderHook(() => useResizableWidth({ ...options, storageKey: 'side' })).result.current.width,
    ).toBe(400)
    localStorage.setItem('side', 'junk')
    expect(
      renderHook(() => useResizableWidth({ ...options, storageKey: 'side' })).result.current.width,
    ).toBe(260)
  })

  it('keeps the initial width inside the limits too', () => {
    const { result } = renderHook(() => useResizableWidth({ initial: 50, min: 200, max: 400 }))
    expect(result.current.width).toBe(200)
  })

  it('stores the width when it changes, but not while dragging', () => {
    const { result } = renderHook(() => useResizableWidth({ ...options, storageKey: 'side' }))
    expect(localStorage.getItem('side')).toBe('260')
    act(() => result.current.onPointerDown(down(), 100))
    move(300)
    expect(localStorage.getItem('side')).toBe('260')
    up()
    expect(localStorage.getItem('side')).toBe('200')
  })

  it('follows the pointer from the panel’s own edge, within the limits', () => {
    const { result } = renderHook(() => useResizableWidth(options))
    const event = down()
    act(() => result.current.onPointerDown(event, 100))
    expect(event.preventDefault).toHaveBeenCalled()
    expect(result.current.dragging).toBe(true)
    expect(document.body.style.cursor).toBe('col-resize')

    move(350)
    expect(result.current.width).toBe(250)
    move(50)
    expect(result.current.width).toBe(200)
    move(900)
    expect(result.current.width).toBe(400)

    up()
    expect(result.current.dragging).toBe(false)
    expect(document.body.style.cursor).toBe('')
    move(250)
    expect(result.current.width).toBe(400)
  })

  it('moves with the arrow keys, by the step, and jumps with Home and End', () => {
    const { result } = renderHook(() => useResizableWidth({ ...options, step: 20 }))
    const left = key('ArrowLeft')
    act(() => result.current.onKeyDown(left))
    expect(result.current.width).toBe(240)
    expect(left.preventDefault).toHaveBeenCalled()
    act(() => result.current.onKeyDown(key('ArrowRight')))
    act(() => result.current.onKeyDown(key('ArrowRight')))
    expect(result.current.width).toBe(280)
    act(() => result.current.onKeyDown(key('Home')))
    expect(result.current.width).toBe(200)
    act(() => result.current.onKeyDown(key('ArrowLeft')))
    expect(result.current.width).toBe(200)
    act(() => result.current.onKeyDown(key('End')))
    expect(result.current.width).toBe(400)
  })

  it('leaves other keys alone', () => {
    const { result } = renderHook(() => useResizableWidth(options))
    const other = key('a')
    act(() => result.current.onKeyDown(other))
    expect(other.preventDefault).not.toHaveBeenCalled()
    expect(result.current.width).toBe(260)
  })

  it('goes back to the initial width on reset', () => {
    const { result } = renderHook(() => useResizableWidth(options))
    act(() => result.current.onKeyDown(key('End')))
    act(() => result.current.reset())
    expect(result.current.width).toBe(260)
  })
})
