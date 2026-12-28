import { describe, expect, it } from 'vitest'
import { reconcile } from './reconcile'

const node = (id: string, status: string, x = 0) => ({
  id,
  position: { x, y: 0 },
  selected: false,
  data: { status },
})

describe('reconcile', () => {
  const built = [node('a', 'running'), node('b', 'queued')]
  const held = built.map((n) => ({ ...n, position: { x: 50, y: 9 }, measured: { width: 10 } }))

  it('keeps the held object for a node built the same as last time', () => {
    const next = reconcile(held, [node('a', 'running'), node('b', 'queued')], built)
    expect(next[0]).toBe(held[0])
    expect(next[1]).toBe(held[1])
  })

  it('takes a change and keeps what React Flow added, dragged position included', () => {
    const [a, b] = reconcile(held, [node('a', 'done'), node('b', 'queued')], built)
    expect(a).toMatchObject({
      data: { status: 'done' },
      position: { x: 50, y: 9 },
      measured: { width: 10 },
    })
    expect(b).toBe(held[1])
  })

  it('moves a node when the build moved it, and adds a new one as built', () => {
    const fresh = node('c', 'queued')
    const next = reconcile(held, [node('a', 'running', 200), fresh], built)
    expect(next[0].position).toEqual({ x: 200, y: 0 })
    expect(next[1]).toBe(fresh)
  })
})
