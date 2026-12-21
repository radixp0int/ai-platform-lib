import { describe, expect, it, vi } from 'vitest'
import type { ChatEvent } from './chatEngine'
import type { WSEvent } from './wsProtocol'
import { createWsResponder, type ChatSocket, type WsResponderOptions } from './wsResponder'

type Wire = WSEvent extends infer E
  ? E extends WSEvent
    ? Omit<E, 'streamId' | 'timestamp'>
    : never
  : never

/** A socket the test drives by hand: it opens, speaks and closes when told to. */
function fakeSocket() {
  const sent: string[] = []
  let readyState: ChatSocket['readyState'] = 0
  let closedByClient = false
  const socket: ChatSocket = {
    get readyState() {
      return readyState
    },
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    send: (data) => void sent.push(String(data)),
    close: () => {
      closedByClient = true
      readyState = 3
    },
  }
  const fire = (handler: 'onopen' | 'onmessage' | 'onerror' | 'onclose', event: Event) =>
    (socket[handler] as ((event: Event) => void) | null)?.(event)
  return {
    socket,
    sent,
    get closedByClient() {
      return closedByClient
    },
    open() {
      readyState = 1
      fire('onopen', new Event('open'))
    },
    say(event: Wire) {
      const data = JSON.stringify({ streamId: 's1', timestamp: 0, ...event })
      fire('onmessage', new MessageEvent('message', { data }))
    },
    sayRaw(data: string) {
      fire('onmessage', new MessageEvent('message', { data }))
    },
    refuse() {
      readyState = 3
      fire('onerror', new Event('error'))
      fire('onclose', new Event('close'))
    },
    hangUp() {
      readyState = 3
      fire('onclose', new Event('close'))
    },
  }
}

/** Starts a turn and collects what the responder yields until it finishes. */
function start(prompt = 'hello', options?: WsResponderOptions) {
  const server = fakeSocket()
  const urls: string[] = []
  const responder = createWsResponder(
    'wss://example.test/chat',
    (url) => {
      urls.push(url)
      return server.socket
    },
    options,
  )
  const controller = new AbortController()
  const events: ChatEvent[] = []
  const finished = (async () => {
    for await (const event of responder(prompt, controller.signal)) events.push(event)
    return events
  })()
  return { server, urls, controller, events, finished }
}

/** What every response the fake socket sends opens with. */
const NAMED = { type: 'server-id', serverId: 's1' } as const

describe('createWsResponder', () => {
  it('reports that the mock WebSocket protocol cannot send attachments', async () => {
    const connect = vi.fn(() => fakeSocket().socket)
    const responder = createWsResponder('wss://example.test', connect)
    const events = []
    for await (const event of responder('read', new AbortController().signal, {
      attachments: [{ name: 'file.txt', file: new File(['x'], 'file.txt') }],
    }))
      events.push(event)
    expect(connect).not.toHaveBeenCalled()
    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'error',
        recoverable: false,
        fault: expect.objectContaining({ code: 'ATTACHMENTS_UNSUPPORTED' }),
      }),
    )
  })

  it('connects to its URL and sends the prompt once the socket opens', async () => {
    const { server, urls, finished } = start('What is our reply target?')
    expect(urls).toEqual(['wss://example.test/chat'])
    expect(server.sent).toEqual([])

    server.open()
    expect(server.sent.map((frame) => JSON.parse(frame))).toEqual([
      { type: 'chat', prompt: 'What is our reply target?' },
    ])
    server.hangUp()
    await finished
  })

  it('ignores a socket error after a summary', async () => {
    const { server, finished } = start()
    server.open()
    server.say({ type: 'summary', text: 'Done' })
    server.refuse()
    expect((await finished).map((event) => event.type)).toEqual(['server-id', 'done'])
  })

  it('reports a premature close as a transport error', async () => {
    const { server, finished } = start()
    server.open()
    server.say({ type: 'token', text: 'partial', index: 0 })
    server.hangUp()
    expect(await finished).toContainEqual(
      expect.objectContaining({
        type: 'error',
        recoverable: false,
        fault: expect.objectContaining({ source: 'transport', code: 'SOCKET_CLOSED' }),
      }),
    )
  })

  it('turns the reasoning and answer streams into deltas, in order', async () => {
    const { server, finished } = start()
    server.open()
    server.say({ type: 'thinking', text: 'Let me ', index: 0 })
    server.say({ type: 'thinking', text: 'check.', index: 1 })
    server.say({ type: 'thought', text: 'Let me check.' })
    server.say({ type: 'token', text: 'Forty-five ', index: 0 })
    server.say({ type: 'token', text: 'days.', index: 1 })
    server.say({ type: 'summary', text: 'Forty-five days.', model: 'm-1', tokens: 9 })

    expect(await finished).toEqual([
      // Every event carries the stream's id; it is handed over once, first.
      NAMED,
      { type: 'thinking', delta: 'Let me ' },
      { type: 'thinking', delta: 'check.' },
      { type: 'thinking-done', fullText: 'Let me check.' },
      { type: 'content', delta: 'Forty-five ' },
      { type: 'content', delta: 'days.' },
      { type: 'done', fullText: 'Forty-five days.', model: 'm-1', tokens: 9 },
    ])
  })

  it('unpacks the summary: sources first, then done, then follow-ups', async () => {
    const { server, finished } = start()
    server.open()
    const sources = [{ id: 1, title: 'Response policy', markdown: '# Policy' }]
    const highlights = [{ referenceNumber: 1, sections: [{ idx: 0, start: 2, end: 8 }] }]
    server.say({
      type: 'summary',
      text: 'See [1].',
      sources,
      highlights,
      followups: ['And last quarter?'],
      errors: [{ message: 'Not reranked', code: 'RERANK_SKIPPED', count: 2, recoverable: true }],
    })

    const events = await finished
    expect(events.map((event) => event.type)).toEqual(['server-id', 'sources', 'done', 'followups'])
    expect(events[1]).toEqual({ type: 'sources', sources, highlights })
    // `recoverable` belongs to the wire; the fault the UI keeps does not carry it.
    expect(events[2]).toMatchObject({
      errors: [{ message: 'Not reranked', code: 'RERANK_SKIPPED', count: 2 }],
    })
    expect(events[3]).toEqual({ type: 'followups', items: ['And last quarter?'] })
  })

  it('passes a tool call through at each stage', async () => {
    const { server, finished } = start()
    server.open()
    server.say({
      type: 'tool',
      name: 'live_price',
      toolCallId: 't1',
      status: 'started',
      input: { sku: 'CTN-40' },
    })
    server.say({
      type: 'tool',
      name: 'live_price',
      toolCallId: 't1',
      status: 'failed',
      error: 'Timed out',
    })
    server.say({ type: 'summary', text: 'ok' })

    const [, started, failed] = await finished
    expect(started).toEqual({
      type: 'tool',
      toolCall: {
        name: 'live_price',
        toolCallId: 't1',
        status: 'started',
        input: { sku: 'CTN-40' },
      },
    })
    expect(failed).toMatchObject({ toolCall: { status: 'failed', error: 'Timed out' } })
  })

  it('reports a recoverable error and keeps listening', async () => {
    const { server, finished } = start()
    server.open()
    server.say({
      type: 'error',
      message: 'Search fell back',
      code: 'SEARCH_FALLBACK',
      source: 'retrieval',
      detail: { index: 'secondary' },
      recoverable: true,
    })
    server.say({ type: 'token', text: 'Still here.', index: 0 })
    server.say({ type: 'summary', text: 'Still here.' })

    const events = await finished
    expect(events[1]).toEqual({
      type: 'error',
      recoverable: true,
      fault: {
        message: 'Search fell back',
        code: 'SEARCH_FALLBACK',
        source: 'retrieval',
        detail: { index: 'secondary' },
      },
    })
    expect(events.at(-1)?.type).toBe('done')
  })

  it('ends the turn on a fatal error, and hangs up', async () => {
    const { server, finished } = start()
    server.open()
    server.say({ type: 'token', text: 'Partly', index: 0 })
    server.say({ type: 'error', message: 'Model stopped', recoverable: false })

    const events = await finished
    expect(events.at(-1)).toEqual({
      type: 'error',
      recoverable: false,
      fault: { message: 'Model stopped' },
    })
    // A server that keeps talking is talking to nobody.
    server.say({ type: 'token', text: ' ignored', index: 1 })
    expect(events).toHaveLength(3)
    expect(server.closedByClient).toBe(true)
  })

  it('reports a refused connection as a fault instead of throwing', async () => {
    const { server, finished } = start()
    server.refuse()

    const events = await finished
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      type: 'error',
      recoverable: false,
      fault: { code: 'SOCKET_UNREACHABLE', source: 'transport' },
    })
    expect(server.sent).toEqual([])
  })

  it('ends the stream when the server closes without a closing event', async () => {
    const { server, finished } = start()
    server.open()
    server.say({ type: 'token', text: 'Half an ans', index: 0 })
    server.hangUp()

    expect(await finished).toEqual([
      NAMED,
      { type: 'content', delta: 'Half an ans' },
      expect.objectContaining({
        type: 'error',
        fault: expect.objectContaining({ code: 'SOCKET_CLOSED' }),
      }),
    ])
  })

  it('skips a frame that is not JSON', async () => {
    const { server, finished } = start()
    server.open()
    server.sayRaw('<html>502 Bad Gateway</html>')
    server.say({ type: 'summary', text: 'ok' })
    expect((await finished).map((event) => event.type)).toEqual(['server-id', 'done'])
  })

  it('closes the socket when the turn is aborted', async () => {
    const { server, controller, finished } = start()
    server.open()
    server.say({ type: 'token', text: 'One', index: 0 })
    controller.abort()

    await finished
    expect(server.closedByClient).toBe(true)
  })

  it('closes the socket when the consumer stops reading', async () => {
    const server = fakeSocket()
    const responder = createWsResponder('wss://example.test/chat', () => server.socket)
    const stream = responder('hello', new AbortController().signal)
    const first = stream.next()
    server.open()
    server.say({ type: 'token', text: 'One', index: 0 })
    await first
    await stream.return(undefined)
    expect(server.closedByClient).toBe(true)
  })
})

describe('createWsResponder, the unreachable message', () => {
  async function refused(options?: Parameters<typeof createWsResponder>[2]) {
    const server = fakeSocket()
    const responder = createWsResponder('wss://example.test/chat', () => server.socket, options)
    const events: ChatEvent[] = []
    const run = (async () => {
      for await (const event of responder('hello', new AbortController().signal)) events.push(event)
    })()
    server.refuse()
    await run
    return events[0]
  }

  it('is a note naming the demo server unless you say otherwise', async () => {
    expect(await refused()).toMatchObject({
      fault: {
        message: expect.stringContaining('Demo server not reachable at wss://example.test/chat'),
      },
    })
  })

  it('says your own words', async () => {
    expect(
      await refused({ unreachableMessage: 'We can’t reach the assistant right now.' }),
    ).toMatchObject({
      fault: { message: 'We can’t reach the assistant right now.', code: 'SOCKET_UNREACHABLE' },
    })
  })

  it('says your words from the address it tried', async () => {
    expect(await refused({ unreachableMessage: (url) => `No answer from ${url}.` })).toMatchObject({
      fault: { message: 'No answer from wss://example.test/chat.' },
    })
  })
})

describe('createWsResponder, naming the answer', () => {
  /** A server that puts the answer's id on its summary, not in `streamId`. */
  const summaryFrame = (answerId: string) =>
    JSON.stringify({ type: 'summary', streamId: 's1', timestamp: 0, text: 'Done.', answerId })
  const onSummary: WsResponderOptions['serverId'] = (frame) =>
    frame.type === 'summary' ? (frame as { answerId?: string }).answerId : undefined

  it('reads the id from the summary, in the place you name', async () => {
    const { server, finished } = start('hello', { serverId: onSummary })
    server.open()
    server.say({ type: 'token', text: 'Done', index: 0 })
    server.sayRaw(summaryFrame('ans_9'))

    expect(await finished).toEqual([
      { type: 'content', delta: 'Done' },
      // Ahead of the frame that carries it, and not the stream's own id.
      { type: 'server-id', serverId: 'ans_9' },
      { type: 'done', fullText: 'Done.', model: undefined, tokens: undefined, errors: undefined },
    ])
  })

  it('gives an answer stopped before its summary no id, when the id only comes with it', async () => {
    const { server, finished } = start('hello', { serverId: onSummary })
    server.open()
    server.say({ type: 'token', text: 'Half an ans', index: 0 })
    server.hangUp()

    expect((await finished).map((event) => event.type)).toEqual(['content', 'error'])
  })

  it('lets a later id replace the stream’s, and says nothing when it does not change', async () => {
    const { server, finished } = start('hello', {
      serverId: (frame) => onSummary(frame) ?? frame.streamId,
    })
    server.open()
    server.say({ type: 'token', text: 'One ', index: 0 })
    server.say({ type: 'token', text: 'two', index: 1 })
    server.sayRaw(summaryFrame('ans_9'))

    const events = await finished
    expect(events.filter((event) => event.type === 'server-id')).toEqual([
      { type: 'server-id', serverId: 's1' },
      { type: 'server-id', serverId: 'ans_9' },
    ])
    // The replacement comes before `done`, so the finished answer carries it.
    expect(events.at(-1)?.type).toBe('done')
    expect(events.at(-2)).toEqual({ type: 'server-id', serverId: 'ans_9' })
  })

  it('skips a frame the reader names nothing for, even an empty one', async () => {
    const { server, finished } = start('hello', { serverId: () => '' })
    server.open()
    server.say({ type: 'summary', text: 'ok' })
    expect((await finished).map((event) => event.type)).toEqual(['done'])
  })
})
