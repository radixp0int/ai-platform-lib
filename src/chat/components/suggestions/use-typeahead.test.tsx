import { act, renderHook } from '@testing-library/react'
import type { KeyboardEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useTypeahead, type UseTypeaheadOptions } from './use-typeahead'

afterEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
})

const TODAY = [{ text: 'What changed this week?' }, { text: 'Which contracts renew soon?' }]
const POOL = [{ text: 'Who owns the audit?' }, { text: 'Which vendors are late?' }]

const key = (k: string, extra: Partial<KeyboardEvent> = {}) =>
  ({
    key: k,
    shiftKey: false,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    ...extra,
  }) as unknown as KeyboardEvent

function setup(props: Partial<UseTypeaheadOptions> = {}, on = true) {
  const onAccept = vi.fn()
  const hook = renderHook(
    (p: Partial<UseTypeaheadOptions>) =>
      useTypeahead({ value: '', onAccept, suggestions: TODAY, pool: POOL, ...p }),
    { initialProps: props },
  )
  if (on) act(() => hook.result.current.setEnabled(true))
  return { ...hook, onAccept }
}
const focus = (result: { current: ReturnType<typeof useTypeahead> }) =>
  act(() => result.current.inputProps.onFocus())

describe('useTypeahead', () => {
  it('is off until it is switched on, and then shows nothing until the box has focus', () => {
    const { result } = setup({}, false)
    expect(result.current.enabled).toBe(false)
    focus(result)
    expect(result.current.list).toBeNull()
    act(() => result.current.setEnabled(true))
    expect(result.current.list).not.toBeNull()
  })

  it('shows today’s suggestions for an empty draft', () => {
    const { result } = setup()
    expect(result.current.list).toBeNull()
    focus(result)
    expect(result.current.list?.label).toBe('Suggested for today')
    expect(result.current.list?.items).toEqual(TODAY)
    expect(result.current.ghost).toBe('')
  })

  it('narrows to matches while typing, and offers the rest of the best one as ghost text', () => {
    const { result } = setup({ value: 'Which con' })
    focus(result)
    expect(result.current.list?.label).toBe('Matches')
    expect(result.current.list?.items.map((s) => s.text)).toEqual(['Which contracts renew soon?'])
    expect(result.current.ghost).toBe('tracts renew soon?')
  })

  it('hides when nothing matches, and when the box loses focus', () => {
    const { result, rerender } = setup()
    focus(result)
    rerender({ value: 'zzz' })
    expect(result.current.list).toBeNull()
    rerender({ value: '' })
    act(() => result.current.inputProps.onBlur())
    expect(result.current.list).toBeNull()
  })

  it('limits the matches it shows', () => {
    const { result } = setup({ value: 'w', limit: 2 })
    focus(result)
    expect(result.current.list?.items).toHaveLength(2)
  })

  it('wires the listbox to the input only while it is open', () => {
    const { result } = setup()
    expect(result.current.inputProps['aria-controls']).toBeUndefined()
    focus(result)
    expect(result.current.inputProps['aria-controls']).toBe(result.current.list?.id)
    expect(result.current.inputProps['aria-activedescendant']).toBeUndefined()
  })

  it('moves down and up the list with the arrows, and out of it at the top', () => {
    const { result } = setup()
    focus(result)
    const down = key('ArrowDown')
    act(() => void result.current.onKeyDown(down))
    expect(down.preventDefault).toHaveBeenCalled()
    expect(result.current.list?.activeIndex).toBe(0)
    expect(result.current.inputProps['aria-activedescendant']).toBe(`${result.current.list?.id}-0`)
    act(() => void result.current.onKeyDown(key('ArrowDown')))
    act(() => void result.current.onKeyDown(key('ArrowDown')))
    expect(result.current.list?.activeIndex).toBe(0)
    act(() => void result.current.onKeyDown(key('ArrowUp')))
    expect(result.current.list?.activeIndex).toBe(-1)
  })

  it('leaves ArrowUp on an empty draft to the host, until it is walking the list', () => {
    const { result } = setup()
    focus(result)
    expect(result.current.onKeyDown(key('ArrowUp'))).toBe(false)
    act(() => void result.current.onKeyDown(key('ArrowDown')))
    const up = key('ArrowUp')
    expect(result.current.onKeyDown(up)).toBe(true)
  })

  it('wraps up from nothing to the last row when typing', () => {
    const { result } = setup({ value: 'w' })
    focus(result)
    act(() => void result.current.onKeyDown(key('ArrowUp')))
    expect(result.current.list?.activeIndex).toBe(result.current.list!.items.length - 1)
    act(() => void result.current.onKeyDown(key('ArrowUp')))
    expect(result.current.list?.activeIndex).toBe(result.current.list!.items.length - 2)
  })

  it('accepts the best match on Tab, or the highlighted row', () => {
    const { result, onAccept } = setup({ value: 'Which con' })
    focus(result)
    expect(result.current.onKeyDown(key('Tab'))).toBe(true)
    expect(onAccept).toHaveBeenLastCalledWith('Which contracts renew soon?')
    const { result: r2, onAccept: accept2 } = setup()
    focus(r2)
    act(() => void r2.current.onKeyDown(key('ArrowDown')))
    act(() => void r2.current.onKeyDown(key('ArrowDown')))
    act(() => void r2.current.onKeyDown(key('Tab')))
    expect(accept2).toHaveBeenLastCalledWith(TODAY[1].text)
  })

  it('does not take Tab with Shift, or with nothing highlighted and no ghost', () => {
    const { result } = setup()
    focus(result)
    expect(result.current.onKeyDown(key('Tab'))).toBe(false)
    act(() => void result.current.onKeyDown(key('ArrowDown')))
    expect(result.current.onKeyDown(key('Tab', { shiftKey: true }))).toBe(false)
  })

  it('accepts the highlighted row on Enter, and leaves Enter alone otherwise', () => {
    const { result, onAccept } = setup()
    focus(result)
    expect(result.current.onKeyDown(key('Enter'))).toBe(false)
    act(() => void result.current.onKeyDown(key('ArrowDown')))
    expect(result.current.onKeyDown(key('Enter'))).toBe(true)
    expect(onAccept).toHaveBeenCalledWith(TODAY[0].text)
    expect(result.current.onKeyDown(key('Enter', { shiftKey: true }))).toBe(false)
  })

  it('hides on Escape until the next keystroke, without letting Escape go further', () => {
    const { result } = setup()
    focus(result)
    const esc = key('Escape')
    let taken = false
    act(() => {
      taken = result.current.onKeyDown(esc)
    })
    expect(taken).toBe(true)
    expect(esc.stopPropagation).toHaveBeenCalled()
    expect(result.current.list).toBeNull()
    act(() => result.current.onInput())
    expect(result.current.list).not.toBeNull()
  })

  it('leaves every key alone while it is closed, and other keys when open', () => {
    const { result } = setup({}, false)
    expect(result.current.onKeyDown(key('ArrowDown'))).toBe(false)
    act(() => result.current.setEnabled(true))
    focus(result)
    expect(result.current.onKeyDown(key('a'))).toBe(false)
  })

  it('forgets the highlighted row on reset, and when the picker picks', () => {
    const { result, onAccept } = setup()
    focus(result)
    act(() => void result.current.onKeyDown(key('ArrowDown')))
    act(() => result.current.reset())
    expect(result.current.list?.activeIndex).toBe(-1)
    act(() => result.current.list!.onSelect?.('What changed this week?'))
    expect(onAccept).toHaveBeenCalledWith('What changed this week?')
  })

  it('remembers the switch under its key', () => {
    const first = setup({ storageKey: 'ta:test' }, false)
    act(() => first.result.current.setEnabled(true))
    first.unmount()
    const second = setup({ storageKey: 'ta:test' }, false)
    expect(second.result.current.enabled).toBe(true)
    act(() => second.result.current.setEnabled(false))
    second.unmount()
    expect(setup({ storageKey: 'ta:test' }, false).result.current.enabled).toBe(false)
  })
})

describe('useTypeahead, your own heading', () => {
  it('heads today’s suggestions with it, and still says Matches once something is typed', () => {
    const { result, rerender } = setup({ heading: 'Try asking' })
    focus(result)
    expect(result.current.list?.label).toBe('Try asking')
    rerender({ heading: 'Try asking', value: 'Which con' })
    expect(result.current.list?.label).toBe('Matches')
  })
})
