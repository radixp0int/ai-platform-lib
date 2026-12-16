import { act, render, renderHook } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MapTurn } from '../../engine/conversation-map'
import { useConversationMap } from './use-conversation-map'

const turns: MapTurn[] = [1, 2, 3].map((id) => ({
  id,
  question: `Q${id}`,
  kind: 'text',
  shapes: ['p'],
}))

/** jsdom lays nothing out, so each message reports the top it is given. */
function Thread({
  expose,
  enabled = true,
}: {
  expose: (v: ReturnType<typeof useConversationMap>) => void
  enabled?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  expose(useConversationMap(ref, turns, enabled))
  return (
    <div ref={ref} data-testid="scroller">
      <div>
        {turns.map((t) => (
          <p key={t.id} data-message-id={t.id} />
        ))}
      </div>
    </div>
  )
}

function layout(el: HTMLElement, { height = 500, total = 3000 } = {}) {
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: height })
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: total })
  el.scrollTo = vi.fn() as unknown as typeof el.scrollTo
  el.getBoundingClientRect = () => ({ top: 100 - el.scrollTop }) as DOMRect
  el.querySelectorAll('[data-message-id]').forEach((node, i) => {
    node.getBoundingClientRect = () => ({ top: 100 + i * 1000 - el.scrollTop }) as DOMRect
  })
}

afterEach(() => vi.restoreAllMocks())

describe('useConversationMap', () => {
  it('measures where each question starts, and when the thread is long enough', async () => {
    let latest!: ReturnType<typeof useConversationMap>
    const { getByTestId, rerender } = render(<Thread expose={(v) => (latest = v)} />)
    expect(latest.worth).toBe(false)
    layout(getByTestId('scroller'))
    rerender(<Thread expose={(v) => (latest = v)} />)
    await act(async () => {
      getByTestId('scroller').dispatchEvent(new Event('scroll'))
      await new Promise((r) => requestAnimationFrame(r))
    })
    expect(latest.geometry.tops).toEqual([0, 1000, 2000])
    expect(latest.worth).toBe(true)
    expect(latest.current).toBe(0)
  })

  it('jumps a little above a question, and scrubs to centre a point', async () => {
    let latest!: ReturnType<typeof useConversationMap>
    const { getByTestId } = render(<Thread expose={(v) => (latest = v)} />)
    const el = getByTestId('scroller')
    layout(el)
    await act(async () => {
      el.dispatchEvent(new Event('scroll'))
      await new Promise((r) => requestAnimationFrame(r))
    })
    latest.jump(1)
    expect(el.scrollTo).toHaveBeenLastCalledWith({ top: 988, behavior: 'smooth' })
    latest.scrub(0.5, true)
    expect(el.scrollTo).toHaveBeenLastCalledWith({ top: 1250, behavior: 'auto' })
    latest.scrub(1)
    expect(el.scrollTo).toHaveBeenLastCalledWith({ top: 2500, behavior: 'smooth' })
  })

  it('moves instantly when the reader prefers reduced motion', async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never
    let latest!: ReturnType<typeof useConversationMap>
    const { getByTestId } = render(<Thread expose={(v) => (latest = v)} />)
    const el = getByTestId('scroller')
    layout(el)
    await act(async () => {
      el.dispatchEvent(new Event('scroll'))
      await new Promise((r) => requestAnimationFrame(r))
    })
    latest.jump(2)
    expect(el.scrollTo).toHaveBeenLastCalledWith({ top: 1988, behavior: 'auto' })
    // @ts-expect-error restore jsdom, which has no matchMedia
    delete window.matchMedia
  })

  it('measures nothing when it is off', () => {
    const { result } = renderHook(() => useConversationMap({ current: null }, turns, false))
    expect(result.current.worth).toBe(false)
    expect(result.current.geometry.tops).toEqual([])
  })

  it('puts a question it cannot find where the one before it is', async () => {
    let latest!: ReturnType<typeof useConversationMap>
    const { getByTestId } = render(<Thread expose={(v) => (latest = v)} />)
    const el = getByTestId('scroller')
    layout(el)
    el.querySelector('[data-message-id="2"]')!.remove()
    await act(async () => {
      el.dispatchEvent(new Event('scroll'))
      await new Promise((r) => requestAnimationFrame(r))
    })
    expect(latest.geometry.tops).toEqual([0, 0, 2000])
  })

  it('does nothing to move a thread that is not there', () => {
    const { result } = renderHook(() => useConversationMap({ current: null }, turns, true))
    expect(() => {
      result.current.jump(1)
      result.current.scrub(0.5)
    }).not.toThrow()
  })
})
