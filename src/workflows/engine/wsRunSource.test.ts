import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWsRunSource, wsRunSource } from './wsRunSource'
import type { RunEvent, RunSource } from './types'
import type { ServerMessage, WireRun, WireStep } from './wireProtocol'

/** A socket the test drives by hand. */
class FakeSocket {
  static instances: FakeSocket[] = []
  static readonly CONNECTING = 0
  static readonly OPEN = 1
  static readonly CLOSING = 2
  static readonly CLOSED = 3
  static refuse = false

  readyState = 0
  sent: unknown[] = []
  closedByClient = false
  onopen: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null

  url: string
  constructor(url: string) {
    if (FakeSocket.refuse) throw new Error('blocked')
    this.url = url
    FakeSocket.instances.push(this)
  }
  send(data: string) {
    this.sent.push(JSON.parse(data))
  }
  close() {
    this.closedByClient = true
    this.readyState = 3
  }
  open() {
    this.readyState = 1
    this.onopen?.()
  }
  say(message: object) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
  hangUp() {
    this.readyState = 3
    this.onclose?.()
  }
}

const sockets = () => FakeSocket.instances
const last = () => FakeSocket.instances[FakeSocket.instances.length - 1]

beforeEach(() => {
  FakeSocket.instances = []
  FakeSocket.refuse = false
  sessionStorage.clear()
  vi.stubGlobal('WebSocket', FakeSocket)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

const step = (id: string, column: number): WireStep => ({
  id,
  kind: 'agent',
  stageId: 'a',
  title: id,
  meta: '',
  column,
  row: 0,
  detail: { summary: '', rows: [] },
  io: { inputs: [], outputs: [] },
})

const RUN: WireRun = {
  runId: 'r1',
  variantId: 'rfp-response',
  title: 'RFP',
  header: { primary: 'P', secondary: 'S', tertiary: 'T' },
  actor: { initials: 'DW', name: 'Dana', role: 'Buyer' },
  stages: [{ id: 'a', name: 'A', sub: 'sub', status: 'current' }],
  steps: [step('one', 0), { ...step('two', 1), io: undefined }],
  edges: [
    { from: 'one', to: 'two', rule: 'feeds' },
    { from: 'one', to: 'two', rule: 'never' },
  ],
  statuses: { one: 'done', two: 'waiting' },
  phase: 'awaiting',
  awaiting: [{ stepId: 'two', decisions: ['approved'] }],
  focusStepId: 'two',
  inputs: { client: 'Acme' },
}

const envelope = (seq: number) => ({ runId: 'r1', seq, timestamp: 0 })
const snapshot = (seq = 0, run: WireRun = RUN): ServerMessage => ({
  type: 'run.snapshot',
  run,
  log: [],
  variants: [{ id: 'rfp-response', label: 'RFP', blurb: 'Respond' }],
  ...envelope(seq),
})

/** A source with one listener, a connected socket, and the first snapshot delivered. */
function connected(url = 'ws://run.test') {
  const source = createWsRunSource(url)
  const events: RunEvent[] = []
  const unsubscribe = source.subscribe((e) => events.push(e))
  const socket = last()
  socket.open()
  socket.say(snapshot())
  return { source, events, socket, unsubscribe, take: () => events.splice(0) }
}

const types = (events: RunEvent[]) => events.map((e) => e.type)

describe('createWsRunSource', () => {
  describe('connecting', () => {
    it('opens one socket for the first listener and starts a run when it has none', () => {
      const source = createWsRunSource('ws://run.test')
      const events: RunEvent[] = []
      source.subscribe((e) => events.push(e))

      expect(sockets()).toHaveLength(1)
      expect(last().url).toBe('ws://run.test')
      expect(events).toEqual([{ type: 'connection', state: 'connecting' }])

      last().open()
      expect(events.at(-1)).toEqual({ type: 'connection', state: 'open' })
      expect(last().sent).toEqual([{ type: 'run.start', variantId: 'loan-review' }])
    })

    it('shares the socket with a second listener, and hands it the last snapshot', () => {
      const { source, take } = connected()
      take()
      const later: RunEvent[] = []
      source.subscribe((e) => later.push(e))
      expect(sockets()).toHaveLength(1)
      expect(types(later)).toEqual(['snapshot', 'connection'])
    })

    it('hands a late listener the run as it is now, not as it first was', () => {
      const { source, socket } = connected()
      socket.say({ type: 'step.update', stepId: 'two', patch: { status: 'done' }, ...envelope(1) })
      socket.say({ type: 'run.phase', phase: 'finished', ...envelope(2) })
      const later: RunEvent[] = []
      source.subscribe((e) => later.push(e))
      expect(later[0]).toMatchObject({
        type: 'snapshot',
        phase: 'finished',
        statuses: { one: 'done', two: 'done' },
      })
    })

    it('picks up the run this tab was watching, and the variant it asked for', () => {
      sessionStorage.setItem('workflow-run-id', 'r9')
      sessionStorage.setItem('workflow-variant-id', 'onboarding')
      const source = createWsRunSource('ws://run.test')
      source.subscribe(() => {})
      last().open()
      expect(last().sent).toEqual([{ type: 'run.attach', runId: 'r9' }])

      sessionStorage.removeItem('workflow-run-id')
      const other = createWsRunSource('ws://other.test')
      other.subscribe(() => {})
      last().open()
      expect(last().sent).toEqual([{ type: 'run.start', variantId: 'onboarding' }])
    })

    it('says so, recoverably, when a socket cannot be made', () => {
      FakeSocket.refuse = true
      const source = createWsRunSource('ws://run.test')
      const events: RunEvent[] = []
      source.subscribe((e) => events.push(e))
      expect(events).toEqual([
        { type: 'connection', state: 'connecting' },
        expect.objectContaining({ type: 'error', code: 'SOCKET_UNREACHABLE', recoverable: true }),
      ])
    })

    it('does not mind storage that throws', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('denied')
      })
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('denied')
      })
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
        throw new Error('denied')
      })
      const { events, source } = connected()
      expect(events.some((e) => e.type === 'snapshot')).toBe(true)
      source.start('onboarding')
    })
  })

  describe('what the server says', () => {
    it('becomes a snapshot with a graph the canvas can use, and is remembered', () => {
      const { events, source } = connected()
      const event = events.find((e) => e.type === 'snapshot')!
      if (event.type !== 'snapshot') throw new Error('expected a snapshot')

      expect(event.statuses).toEqual({ one: 'done', two: 'waiting' })
      expect(event.statuses).not.toBe(RUN.statuses)
      expect(event.phase).toBe('awaiting')
      expect(event.awaiting).toEqual(RUN.awaiting)
      expect(event.graph).toMatchObject({
        runId: 'r1',
        variantId: 'rfp-response',
        title: 'RFP',
        focusStepId: 'two',
        inputs: { client: 'Acme' },
        epoch: 1,
        stages: [{ id: 'a', name: 'A', sub: 'sub', status: 'current' }],
      })
      expect(event.graph.steps.map((s) => s.id)).toEqual(['one', 'two'])
      expect(event.graph.stepById.get('two')?.id).toBe('two')
      // Only steps that have I/O are in the map.
      expect(Object.keys(event.graph.io)).toEqual(['one'])
      // Rules come back as the functions the canvas wants.
      const [feeds, never] = event.graph.edges
      expect(feeds.state({ one: 'done', two: 'waiting' })).toBe('active')
      expect(never.state({})).toBe('skipped')

      expect(sessionStorage.getItem('workflow-run-id')).toBe('r1')
      expect(sessionStorage.getItem('workflow-variant-id')).toBe('rfp-response')
      expect(source.variants).toEqual([{ id: 'rfp-response', label: 'RFP', blurb: 'Respond' }])
    })

    it('counts each snapshot as a new layout, and treats a run without inputs as having none', () => {
      const { socket, take } = connected()
      take()
      const { inputs: _inputs, ...bare } = RUN
      socket.say(snapshot(0, bare))
      const [event] = take()
      if (event.type !== 'snapshot') throw new Error('expected a snapshot')
      expect(event.graph.epoch).toBe(2)
      expect(event.graph.inputs).toEqual({})
    })

    it('passes each kind of update along', () => {
      const { socket, take } = connected()
      take()
      socket.say({ type: 'step.update', stepId: 'two', patch: { status: 'done' }, ...envelope(1) })
      socket.say({ type: 'stage.update', stageId: 'a', patch: { status: 'done' }, ...envelope(2) })
      socket.say({ type: 'log.append', entries: [], ...envelope(3) })
      socket.say({ type: 'run.awaiting', stepId: 'two', decisions: ['declined'], ...envelope(4) })
      socket.say({ type: 'run.phase', phase: 'finished', ...envelope(5) })
      socket.say({
        type: 'run.error',
        message: 'Oops',
        code: 'X',
        recoverable: true,
        ...envelope(6),
      })

      expect(take()).toEqual([
        { type: 'step', stepId: 'two', change: { status: 'done' } },
        { type: 'stage', stageId: 'a', change: { status: 'done' } },
        { type: 'log', entries: [] },
        { type: 'awaiting', stepId: 'two', decisions: ['declined'] },
        { type: 'phase', phase: 'finished' },
        { type: 'error', message: 'Oops', code: 'X', recoverable: true },
      ])
    })

    it('drops an update at or below the last one seen, and starts counting again at a snapshot', () => {
      const { socket, take } = connected()
      take()
      socket.say({ type: 'run.phase', phase: 'running', ...envelope(5) })
      socket.say({ type: 'run.phase', phase: 'paused', ...envelope(5) })
      socket.say({ type: 'run.phase', phase: 'paused', ...envelope(3) })
      expect(take()).toEqual([{ type: 'phase', phase: 'running' }])

      socket.say(snapshot(0))
      take()
      socket.say({ type: 'run.phase', phase: 'paused', ...envelope(1) })
      expect(take()).toEqual([{ type: 'phase', phase: 'paused' }])
    })

    it('ignores a message it cannot read', () => {
      const { socket, take } = connected()
      take()
      socket.onmessage?.({ data: '{nope' })
      expect(take()).toEqual([])
    })

    it('starts a fresh run, quietly, when the server has forgotten this one', () => {
      const { socket, take } = connected()
      take()
      socket.say({
        type: 'run.error',
        message: 'gone',
        code: 'RUN_NOT_FOUND',
        recoverable: true,
        ...envelope(1),
      })
      expect(take()).toEqual([])
      expect(socket.sent.at(-1)).toEqual({ type: 'run.start', variantId: 'rfp-response' })
      expect(sessionStorage.getItem('workflow-run-id')).toBeNull()
    })
  })

  describe('after a server restart', () => {
    it('starts again even though the server counts from the bottom, and only once', () => {
      const { socket, take } = connected()
      socket.say({ type: 'run.phase', phase: 'running', ...envelope(40) })
      take()
      const gone = {
        type: 'run.error',
        message: 'gone',
        code: 'RUN_NOT_FOUND',
        recoverable: true,
        runId: '',
        seq: 1,
        timestamp: 0,
      }
      const sent = socket.sent.length
      socket.say(gone)
      socket.say({ ...gone, seq: 2 })
      expect(socket.sent.slice(sent)).toEqual([{ type: 'run.start', variantId: 'rfp-response' }])
    })
  })

  describe('what the reader asks for', () => {
    it('sends a decision for the run being watched, with its note', () => {
      const { source, socket } = connected()
      source.decide('two', 'approved', 'Looks fine')
      expect(socket.sent.at(-1)).toEqual({
        type: 'run.decide',
        runId: 'r1',
        stepId: 'two',
        decision: 'approved',
        note: 'Looks fine',
      })
    })

    it('sends a control for the run being watched', () => {
      const { source, socket } = connected()
      source.control('pause')
      expect(socket.sent.at(-1)).toEqual({ type: 'run.control', runId: 'r1', action: 'pause' })
    })

    it('has nothing to decide or control before there is a run', () => {
      const source = createWsRunSource('ws://run.test')
      source.subscribe(() => {})
      last().open()
      const sent = last().sent.length
      source.decide('two', 'approved')
      source.control('pause')
      expect(last().sent).toHaveLength(sent)
    })

    it('starts a different run: new variant, no resuming the old one, a fresh count', () => {
      const { source, socket } = connected()
      source.start('onboarding', { name: 'Ada' })
      expect(socket.sent.at(-1)).toEqual({
        type: 'run.start',
        variantId: 'onboarding',
        inputs: { name: 'Ada' },
      })
      expect(sessionStorage.getItem('workflow-run-id')).toBeNull()
      expect(sessionStorage.getItem('workflow-variant-id')).toBe('onboarding')
      // A snapshot of the new run, whose counter began again at 0.
      socket.say(snapshot(0))
      socket.say({ type: 'run.phase', phase: 'running', ...envelope(1) })
    })

    it('holds a request made before the socket is up and sends it first when it opens', () => {
      const source = createWsRunSource('ws://run.test')
      source.start('incident-triage', { service: 'api' })
      expect(sockets()).toHaveLength(1)
      expect(last().sent).toEqual([])
      last().open()
      expect(last().sent).toEqual([
        { type: 'run.start', variantId: 'incident-triage', inputs: { service: 'api' } },
      ])
    })

    it('keeps only the latest request while it waits', () => {
      const source = createWsRunSource('ws://run.test')
      source.subscribe(() => {})
      source.start('onboarding')
      source.start('rfp-response')
      last().open()
      expect(last().sent).toEqual([{ type: 'run.start', variantId: 'rfp-response' }])
    })

    it('holds a request made while it reconnects, and sends it first on the next socket', () => {
      const { source, socket } = connected()
      socket.hangUp()
      source.control('resume')
      // The retry is already on its way; it does not open a second socket.
      expect(sockets()).toHaveLength(1)
      vi.advanceTimersByTime(1000)
      expect(sockets()).toHaveLength(2)
      last().open()
      // The attach is what tells the server this new socket is watching.
      expect(last().sent).toEqual([
        { type: 'run.attach', runId: 'r1' },
        { type: 'run.control', runId: 'r1', action: 'resume' },
      ])
    })

    it('reattaches to the run on a new socket when nothing was asked for', () => {
      const { socket } = connected()
      socket.hangUp()
      vi.advanceTimersByTime(1000)
      last().open()
      expect(last().sent).toEqual([{ type: 'run.attach', runId: 'r1' }])
    })
  })

  describe('when the connection drops', () => {
    it('reports a close with no run ever delivered as a server that is not there, and retries', () => {
      const source = createWsRunSource('ws://run.test')
      const events: RunEvent[] = []
      source.subscribe((e) => events.push(e))
      last().hangUp()
      expect(events.slice(-2)).toEqual([
        { type: 'connection', state: 'closed' },
        expect.objectContaining({ type: 'error', code: 'SOCKET_UNREACHABLE' }),
      ])
      expect(sockets()).toHaveLength(1)
      vi.advanceTimersByTime(1000)
      expect(sockets()).toHaveLength(2)
    })

    it('backs off between attempts, up to a limit, and starts over once connected', () => {
      const source = createWsRunSource('ws://run.test')
      source.subscribe(() => {})
      const waits = [1000, 2000, 4000, 8000, 8000]
      for (const [i, wait] of waits.entries()) {
        last().hangUp()
        vi.advanceTimersByTime(wait - 1)
        expect(sockets()).toHaveLength(i + 1)
        vi.advanceTimersByTime(1)
        expect(sockets()).toHaveLength(i + 2)
      }
      last().open()
      last().hangUp()
      vi.advanceTimersByTime(1000)
      expect(sockets()).toHaveLength(waits.length + 2)
    })

    it('does not call it unreachable when a run had been delivered', () => {
      const { socket, take } = connected()
      take()
      socket.hangUp()
      expect(take()).toEqual([{ type: 'connection', state: 'closed' }])
    })

    it('does not retry when nobody is listening any more', () => {
      const { socket, unsubscribe } = connected()
      unsubscribe()
      socket.hangUp()
      vi.advanceTimersByTime(60_000)
      expect(sockets()).toHaveLength(1)
    })

    it('ignores a socket error; the close carries the news', () => {
      const { socket, take } = connected()
      take()
      socket.onerror?.()
      expect(take()).toEqual([])
    })
  })

  describe('letting go', () => {
    it('closes the socket a moment after the last listener leaves', () => {
      const { socket, unsubscribe } = connected()
      unsubscribe()
      expect(socket.closedByClient).toBe(false)
      vi.advanceTimersByTime(250)
      expect(socket.closedByClient).toBe(true)
    })

    it('keeps the socket when a listener comes straight back, as a remount does', () => {
      const { source, socket, unsubscribe } = connected()
      unsubscribe()
      source.subscribe(() => {})
      vi.advanceTimersByTime(1000)
      expect(socket.closedByClient).toBe(false)
      expect(sockets()).toHaveLength(1)
    })

    it('keeps the socket while another listener is still there', () => {
      const { source, socket, unsubscribe } = connected()
      source.subscribe(() => {})
      unsubscribe()
      vi.advanceTimersByTime(1000)
      expect(socket.closedByClient).toBe(false)
    })

    it('cancels a pending reconnect when it closes', () => {
      const { socket, unsubscribe } = connected()
      socket.hangUp()
      unsubscribe()
      vi.advanceTimersByTime(60_000)
      expect(sockets()).toHaveLength(1)
    })

    it('forgets a close that a new listener made unnecessary', () => {
      const { source, unsubscribe } = connected()
      unsubscribe()
      const timers = vi.getTimerCount()
      source.subscribe(() => {})
      expect(vi.getTimerCount()).toBeLessThan(timers)
    })
  })
})

describe('wsRunSource', () => {
  it('is one source per url', () => {
    const a: RunSource = wsRunSource('ws://same.test')
    expect(wsRunSource('ws://same.test')).toBe(a)
    expect(wsRunSource('ws://different.test')).not.toBe(a)
  })
})
