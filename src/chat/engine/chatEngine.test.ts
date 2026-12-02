import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCannedResponder, type CannedTurn, type ChatEvent } from './chatEngine'
import { A2UI_VERSION, type A2uiAction } from './a2ui/types'

const surface = [{ version: A2UI_VERSION, createSurface: { surfaceId: 's1' } }]
const turns: CannedTurn[] = [
  { match: /form/, thinking: 'a', content: 'Here.', surfaces: surface },
  { onAction: 'submit', thinking: 'b', content: 'Filed.' },
  { thinking: 'c', content: 'Plain.' },
]
const capabilities = { [A2UI_VERSION]: { supportedCatalogIds: ['x'] } }
const action: A2uiAction = {
  name: 'submit',
  surfaceId: 's1',
  sourceComponentId: 'b',
  timestamp: '2026-11-23T00:00:00Z',
  context: {},
}

/** Drains a turn, running the canned pacing on fake timers. */
async function play(gen: AsyncGenerator<ChatEvent>) {
  const events: ChatEvent[] = []
  let done = false
  const drained = (async () => {
    for await (const e of gen) events.push(e)
    done = true
  })()
  while (!done) await vi.advanceTimersByTimeAsync(500)
  await drained
  return events
}

describe('createCannedResponder', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('runs a turn’s tools after its reasoning and before its answer', async () => {
    vi.useFakeTimers()
    const respond = createCannedResponder([
      {
        thinking: 'Look.',
        tools: [{ name: 'log.read', input: { week: 48 }, output: 'one failure' }],
        content: 'Done.',
      },
    ])
    const events: ChatEvent[] = []
    const run = (async () => {
      for await (const event of respond('anything', new AbortController().signal)) {
        events.push(event)
      }
    })()
    await vi.runAllTimersAsync()
    await run

    expect(events.map((e) => e.type)).toEqual([
      'thinking',
      'thinking-done',
      'tool',
      'tool',
      'content',
      'done',
    ])
    const calls = events.flatMap((e) => (e.type === 'tool' ? [e.toolCall] : []))
    expect(calls.map((c) => c.status)).toEqual(['started', 'completed'])
    expect(calls[0].toolCallId).toBe(calls[1].toolCallId)
    expect(calls[0].output).toBeUndefined()
    expect(calls[1].output).toBe('one failure')
  })
})

describe('createCannedResponder and A2UI', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())
  const signal = new AbortController().signal

  it('draws a surface only for a host that sent capabilities', async () => {
    const respond = createCannedResponder(turns)
    const drawn = await play(respond('show me the form', signal, { capabilities }))
    expect(drawn.filter((e) => e.type === 'surface')).toHaveLength(1)
    // The surface follows the text that introduces it, before the turn closes.
    expect(drawn.map((e) => e.type).slice(-2)).toEqual(['surface', 'done'])

    const text = await play(respond('show me the form', signal))
    expect(text.some((e) => e.type === 'surface')).toBe(false)
  })

  it('answers an action with the turn that names it, never a typed prompt', async () => {
    const respond = createCannedResponder(turns)
    const answer = await play(respond('Submitted', signal, { action, capabilities }))
    expect(
      answer
        .filter((e) => e.type === 'content')
        .map((e) => e.type === 'content' && e.delta)
        .join(''),
    ).toBe('Filed.')

    // The action turn is not in the typed-prompt cycle.
    const typed = await play(respond('anything', signal))
    expect(
      typed
        .filter((e) => e.type === 'content')
        .map((e) => e.type === 'content' && e.delta)
        .join(''),
    ).toBe('Plain.')
  })

  it('ends quietly for an action nothing answers', async () => {
    const respond = createCannedResponder(turns)
    expect(await play(respond('x', signal, { action: { ...action, name: 'other' } }))).toEqual([])
  })
})
