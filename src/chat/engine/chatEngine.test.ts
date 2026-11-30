import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCannedResponder, type ChatEvent } from './chatEngine'

afterEach(() => {
  vi.useRealTimers()
})

describe('createCannedResponder', () => {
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
