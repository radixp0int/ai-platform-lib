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

  /** Plays one prompt to the end, with the timers run out. */
  async function play(
    respond: ReturnType<typeof createCannedResponder>,
    prompt = 'anything',
    signal = new AbortController().signal,
  ) {
    const events: ChatEvent[] = []
    const run = (async () => {
      for await (const event of respond(prompt, signal)) events.push(event)
    })()
    await vi.runAllTimersAsync()
    await run
    return events
  }

  it('sends the sources before the words that cite them, and the follow-ups last', async () => {
    vi.useFakeTimers()
    const sources = [{ id: 1, title: 'Policy', markdown: 'Four hours.' }]
    const events = await play(
      createCannedResponder([
        {
          thinking: 'Look.',
          content: 'Within policy [1].',
          sources,
          highlights: [{ referenceNumber: 1, sections: [{ idx: 1, start: 0, end: 5 }] }],
          followups: ['Who owns it?'],
          model: 'canned',
          tokens: 12,
        },
      ]),
    )
    const types = events.map((e) => e.type)
    expect(types.indexOf('sources')).toBeLessThan(types.indexOf('content'))
    expect(types.at(-1)).toBe('followups')
    expect(types.at(-2)).toBe('done')
    expect(events.find((e) => e.type === 'done')).toMatchObject({ model: 'canned', tokens: 12 })
  })

  it('plays a matching turn on demand and cycles through the rest', async () => {
    vi.useFakeTimers()
    const respond = createCannedResponder([
      { thinking: '', content: 'First.' },
      { thinking: '', content: 'Second.' },
      { thinking: '', content: 'Special.', match: /special/i },
    ])
    const text = async (prompt: string) =>
      (await play(respond, prompt)).flatMap((e) => (e.type === 'content' ? [e.delta] : [])).join('')
    expect(await text('hello')).toBe('First.')
    expect(await text('a SPECIAL one')).toBe('Special.')
    expect(await text('hello')).toBe('Second.')
    expect(await text('hello')).toBe('First.')
  })

  it('stalls and reports a recoverable fault, then carries on to the end', async () => {
    vi.useFakeTimers()
    const events = await play(
      createCannedResponder([
        {
          thinking: '',
          content: 'one two three four ',
          fault: { at: 0.5, code: 'E_SLOW', message: 'The index was slow.' } as never,
        },
      ]),
    )
    const error = events.find((e) => e.type === 'error')
    expect(error).toMatchObject({ recoverable: true })
    expect(events.at(-1)?.type).toBe('done')
    expect(events.filter((e) => e.type === 'content')).toHaveLength(4)
  })

  it('ends a fatal fault where it stands: no done, no follow-ups', async () => {
    vi.useFakeTimers()
    const events = await play(
      createCannedResponder([
        {
          thinking: '',
          content: 'one two three four ',
          followups: ['Never sent'],
          fault: { at: 0.5, fatal: true, code: 'E_DOWN', message: 'The index is down.' } as never,
        },
      ]),
    )
    expect(events.find((e) => e.type === 'error')).toMatchObject({ recoverable: false })
    expect(events.map((e) => e.type)).not.toContain('done')
    expect(events.map((e) => e.type)).not.toContain('followups')
    expect(events.filter((e) => e.type === 'content')).toHaveLength(2)
  })

  it('stops with an AbortError when the signal fires, before or during a delay', async () => {
    vi.useFakeTimers()
    const respond = createCannedResponder([{ thinking: 'Hmm.', content: 'Never.' }])
    /** The name of the error the stream ends with, the handler attached first. */
    const endsWith = async (controller: AbortController, abortAfter?: number) => {
      const outcome = (async () => {
        try {
          for await (const event of respond('x', controller.signal)) void event
          return 'finished'
        } catch (error) {
          return (error as Error).name
        }
      })()
      if (abortAfter !== undefined) setTimeout(() => controller.abort(), abortAfter)
      await vi.runAllTimersAsync()
      return outcome
    }

    const already = new AbortController()
    already.abort()
    expect(await endsWith(already)).toBe('AbortError')
    expect(await endsWith(new AbortController(), 100)).toBe('AbortError')
  })
})
