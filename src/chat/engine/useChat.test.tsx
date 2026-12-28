import { Activity, StrictMode, useEffect, useRef } from 'react'
import { act, renderHook, waitFor, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ChatEvent, Responder } from './chatEngine'
import type { AskedOverScope, ToolCall, TurnFault } from './types'
import { useChat } from './useChat'

type Plan = {
  events?: ChatEvent[]
  /** Keeps the turn open until released — or until the turn is aborted. */
  hold?: Promise<void>
  throws?: unknown
}

/** A responder that plays whatever it is told to for each prompt, and records the prompts. */
function scripted(plan: (prompt: string) => Plan = () => ({})) {
  const calls: string[] = []
  const respond: Responder = async function* (prompt, signal) {
    calls.push(prompt)
    const p = plan(prompt)
    for (const event of p.events ?? []) yield event
    if (p.hold) {
      await new Promise<void>((resolve, reject) => {
        void p.hold!.then(resolve)
        signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      })
    }
    if (p.throws !== undefined) throw p.throws
  }
  return Object.assign(respond, { calls })
}

function gate() {
  let release!: () => void
  const promise = new Promise<void>((resolve) => (release = resolve))
  return { promise, release }
}

const answer = (text: string): ChatEvent[] => [{ type: 'content', delta: text }, { type: 'done' }]

const setup = (responder: Responder, options?: Parameters<typeof useChat>[1]) =>
  renderHook(() => useChat(responder, options))

const idle = (result: { current: ReturnType<typeof useChat> }) =>
  waitFor(() => expect(result.current.busy).toBe(false))

const fault = (extra: Partial<TurnFault> = {}): TurnFault => ({ message: 'It broke', ...extra })

describe('useChat', () => {
  describe('one turn', () => {
    it('appends the question and streams the answer into one assistant message', async () => {
      const respond = scripted(() => ({
        events: [
          { type: 'thinking', delta: 'Let me ' },
          { type: 'thinking', delta: 'look.' },
          { type: 'thinking-done' },
          { type: 'content', delta: 'Hello' },
          { type: 'content', delta: ' world' },
          { type: 'done', model: 'test-model', tokens: 42 },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('  hi  '))
      await idle(result)

      const [user, assistant] = result.current.messages
      expect(user).toMatchObject({ role: 'user', content: 'hi' })
      expect(assistant).toMatchObject({
        role: 'assistant',
        content: 'Hello world',
        thinking: 'Let me look.',
        thinkingActive: false,
        streaming: false,
      })
      expect(assistant.thinkingSec).toBeGreaterThanOrEqual(2)
      expect(respond.calls).toEqual(['hi'])
    })

    it('delivers attachments to the responder and retains them on the user message', async () => {
      const file = new File(['hello'], 'notes.txt', { type: 'text/plain' })
      const attachment = { name: file.name, size: file.size, type: file.type, file }
      const respond = vi.fn(async function* () {
        yield { type: 'done' as const }
      })
      const { result } = setup(respond)
      act(() => result.current.send('read this', { attachments: [attachment] }))
      await idle(result)
      expect(respond).toHaveBeenCalledWith('read this', expect.any(AbortSignal), {
        attachments: [attachment],
      })
      expect(result.current.messages[0].attachments).toEqual([attachment])
    })

    it('loads recorded votes with the history', () => {
      const history = [
        { id: 44, role: 'assistant' as const, content: 'Saved', vote: 'down' as const },
      ]
      const { result } = setup(scripted(), { initialMessages: history })
      expect(result.current.messages).toEqual(history)
    })

    it('records a vote in the transcript so the host can save and restore it', () => {
      const history = [
        { id: 44, role: 'assistant' as const, content: 'Saved', serverId: 'answer-44' },
      ]
      const { result } = setup(scripted(), { initialMessages: history })
      act(() => result.current.setVote(44, 'up'))
      expect(result.current.messages[0].vote).toBe('up')
      const saved = JSON.parse(JSON.stringify(result.current.messages))
      act(() => result.current.loadHistory(saved))
      expect(result.current.messages[0].vote).toBe('up')
      act(() => result.current.setVote(44, null))
      expect(result.current.messages[0].vote).toBeNull()
    })

    it('loads another history while a previous reply is still unwinding', async () => {
      const blocked = gate()
      const respond: Responder = async function* () {
        await blocked.promise
        yield { type: 'content', delta: 'old reply' }
      }
      const { result } = setup(respond)
      act(() => result.current.send('old question'))
      const oldAssistantId = result.current.messages[1].id
      const history = [
        {
          id: oldAssistantId,
          role: 'assistant' as const,
          content: 'Saved answer',
          vote: 'up' as const,
        },
      ]
      act(() => result.current.loadHistory(history))
      act(() => blocked.release())
      await idle(result)
      await act(async () => {
        await Promise.resolve()
      })
      expect(result.current.messages).toEqual(history)
    })

    it('can send in the new conversation even if the old responder ignores abort', async () => {
      const blocked = gate()
      const respond: Responder = async function* (prompt) {
        if (prompt === 'old') await blocked.promise
        yield { type: 'content', delta: prompt }
        yield { type: 'done' }
      }
      const { result } = setup(respond)
      act(() => result.current.send('old'))
      act(() =>
        result.current.loadHistory([
          { id: 777, role: 'assistant', content: 'Saved', vote: 'down' },
        ]),
      )
      act(() => result.current.send('new'))
      await idle(result)
      expect(result.current.messages.map((m) => m.content)).toEqual(['Saved', 'new', 'new'])
      act(() => blocked.release())
      await act(async () => {
        await Promise.resolve()
      })
      expect(result.current.messages.map((m) => m.content)).toEqual(['Saved', 'new', 'new'])
      expect(result.current.messages[0].vote).toBe('down')
    })

    it('keeps attachments on queued and retried turns', async () => {
      const block = gate()
      const file = new File(['x'], 'notes.txt')
      const attachment = { name: file.name, file }
      const calls: { prompt: string; attachments?: readonly { name: string }[] }[] = []
      const respond: Responder = async function* (prompt, signal, options) {
        calls.push({ prompt, attachments: options?.attachments })
        if (prompt === 'first')
          await Promise.race([
            block.promise,
            new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve())),
          ])
        yield { type: 'done' }
      }
      const { result } = setup(respond)
      act(() => result.current.send('first'))
      act(() => result.current.send('second', { attachments: [attachment] }))
      expect(result.current.queue[0].attachments).toEqual([attachment])
      act(() => result.current.editQueued(result.current.queue[0].id, 'edited'))
      act(() => block.release())
      await idle(result)
      expect(calls[1]).toEqual({ prompt: 'edited', attachments: [attachment] })
      const answerId = result.current.messages.at(-1)!.id
      act(() => result.current.retry(answerId))
      await idle(result)
      expect(calls[2]).toEqual({ prompt: 'edited', attachments: [attachment] })
    })

    it('passes attachments to the active responder when steering', async () => {
      const blocked = gate()
      const steer = vi.fn().mockReturnValue(true)
      const respond = Object.assign(
        async function* () {
          await blocked.promise
          yield { type: 'done' as const }
        },
        { steer },
      )
      const { result } = setup(respond)
      act(() => result.current.send('running'))
      const file = new File(['x'], 'guide.txt')
      const attachment = { name: file.name, file }
      let accepted = false
      act(() => {
        accepted = result.current.steer!('guide', { attachments: [attachment] })
      })
      expect(accepted).toBe(true)
      expect(steer).toHaveBeenCalledWith('guide', expect.any(AbortSignal), {
        attachments: [attachment],
      })
      act(() => blocked.release())
      await idle(result)
    })

    it('passes attachments through stop-and-send and chain planning', async () => {
      const file = new File(['x'], 'notes.txt')
      const attachment = { name: file.name, file }
      const respond = vi.fn(async function* () {
        yield { type: 'done' as const }
      })
      const { result } = setup(respond)
      act(() => result.current.chain.add('planned', { attachments: [attachment] }))
      expect(result.current.queue[0].attachments).toEqual([attachment])
      act(() => result.current.chain.run())
      await idle(result)
      act(() => result.current.sendNow('urgent', { attachments: [attachment] }))
      await idle(result)
      expect(respond).toHaveBeenLastCalledWith('urgent', expect.any(AbortSignal), {
        attachments: [attachment],
      })
    })

    it('times each phase on the turn’s trace and closes them all', async () => {
      const respond = scripted(() => ({
        events: [
          { type: 'thinking', delta: 'a' },
          { type: 'thinking', delta: 'b' },
          { type: 'thinking-done' },
          { type: 'content', delta: 'x' },
          { type: 'done', model: 'm', tokens: 7 },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)

      const trace = result.current.messages[1].trace!
      expect(trace).toMatchObject({ status: 'ok', model: 'm', tokens: 7 })
      // The repeated thinking delta opened its step only once.
      expect(trace.steps.map((s) => s.id)).toEqual(['thinking', 'content'])
      expect(trace.steps.every((s) => typeof s.ms === 'number')).toBe(true)
      expect(typeof trace.ms).toBe('number')
    })

    it('lets the server’s own text replace what was streamed', async () => {
      const respond = scripted(() => ({
        events: [
          { type: 'thinking', delta: 'draft' },
          { type: 'thinking-done', fullText: 'final thought' },
          { type: 'content', delta: 'draft answer' },
          { type: 'done', fullText: 'final answer' },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)
      expect(result.current.messages[1]).toMatchObject({
        thinking: 'final thought',
        content: 'final answer',
      })
    })

    it('attaches each surface once to a streaming reply and keeps them when it finishes', async () => {
      const finish = gate()
      const respond: Responder = async function* () {
        yield { type: 'assistant-surface', surface: { surfaceId: 'filters' } }
        yield { type: 'assistant-surface', surface: { surfaceId: 'results' } }
        yield { type: 'assistant-surface', surface: { surfaceId: 'filters' } }
        await finish.promise
        yield { type: 'done' }
      }
      const { result } = setup(respond)
      act(() => result.current.send('Find records'))
      const references = [{ surfaceId: 'filters' }, { surfaceId: 'results' }]

      await waitFor(() => {
        expect(result.current.messages[1]).toMatchObject({
          surfaceReferences: references,
          thinkingActive: false,
          streaming: true,
        })
      })
      expect(result.current.messages[0].surfaceReferences).toBeUndefined()
      finish.release()
      await idle(result)

      expect(result.current.messages[1]).toMatchObject({
        content: '',
        surfaceReferences: references,
        streaming: false,
        trace: { status: 'ok', steps: [{ kind: 'content', ms: expect.any(Number) }] },
      })
    })

    it('ignores empty text', () => {
      const respond = scripted()
      const { result } = setup(respond)
      act(() => result.current.send('   '))
      act(() => result.current.sendNow(''))
      act(() => result.current.chain.add(''))
      expect(result.current.messages).toEqual([])
      expect(respond.calls).toEqual([])
    })

    it('keeps tool calls, merging the later events into the first', async () => {
      const call: ToolCall = {
        toolCallId: 't1',
        name: 'log.read',
        status: 'started',
        input: { week: 48 },
      }
      const respond = scripted(() => ({
        events: [
          { type: 'tool', toolCall: call },
          {
            type: 'tool',
            toolCall: { ...call, status: 'completed', input: undefined, output: 'ok' },
          },
          { type: 'tool', toolCall: { toolCallId: 't2', name: 'other', status: 'started' } },
          { type: 'done' },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)

      const { tools, trace } = result.current.messages[1]
      expect(tools).toEqual([
        { ...call, status: 'completed', input: { week: 48 }, output: 'ok', error: undefined },
        { toolCallId: 't2', name: 'other', status: 'started' },
      ])
      expect(trace!.steps.find((s) => s.id === 't1')).toMatchObject({
        kind: 'tool',
        label: 'log.read',
      })
      expect(typeof trace!.steps.find((s) => s.id === 't1')!.ms).toBe('number')
      expect(trace!.status).toBe('ok')
    })

    it('calls a turn recovered when a tool failed but the answer arrived', async () => {
      const respond = scripted(() => ({
        events: [
          { type: 'tool', toolCall: { toolCallId: 't', name: 'x', status: 'started' } },
          {
            type: 'tool',
            toolCall: { toolCallId: 't', name: 'x', status: 'failed', error: 'boom' },
          },
          ...answer('fine'),
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)
      expect(result.current.messages[1].trace!.status).toBe('recovered')
      expect(result.current.messages[1].tools![0].error).toBe('boom')
    })

    it('keeps sources, highlights and follow-ups', async () => {
      const sources = [{ id: 1, title: 'Doc', markdown: '# Doc' }]
      const highlights = [{ referenceNumber: 1, passages: ['x'] }] as never
      const respond = scripted(() => ({
        events: [
          { type: 'sources', sources, highlights },
          { type: 'followups', items: ['And then?'] },
          { type: 'done' },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)
      expect(result.current.messages[1]).toMatchObject({
        sources,
        highlights,
        followups: ['And then?'],
      })
    })
  })

  describe('faults', () => {
    it('notes a recoverable fault on the trace and carries on answering', async () => {
      const respond = scripted(() => ({
        events: [
          { type: 'content', delta: 'a' },
          { type: 'error', recoverable: true, fault: fault({ code: 'RETRIEVAL' }) },
          { type: 'content', delta: 'b' },
          { type: 'done' },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)

      const message = result.current.messages[1]
      expect(message.content).toBe('ab')
      expect(message.error).toBeUndefined()
      expect(message.trace!.status).toBe('recovered')
      expect(message.trace!.steps.filter((s) => s.kind === 'fault')).toHaveLength(1)
    })

    it('fails the turn on a fatal error, keeping what was streamed', async () => {
      const respond = scripted(() => ({
        events: [
          { type: 'content', delta: 'partial' },
          { type: 'error', recoverable: false, fault: fault({ code: 'DOWN' }) },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)

      const message = result.current.messages[1]
      expect(message.content).toBe('partial')
      expect(message.error).toMatchObject({ code: 'DOWN' })
      expect(message.streaming).toBe(false)
      expect(message.trace!.status).toBe('failed')
    })

    it('adds the faults reported with the answer, once each by code, without inventing a time', async () => {
      const respond = scripted(() => ({
        events: [
          { type: 'error', recoverable: true, fault: fault({ code: 'A' }) },
          {
            type: 'done',
            errors: [fault({ code: 'A' }), fault({ code: 'B' }), fault({ code: 'B' }), fault()],
          },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)

      const faults = result.current.messages[1].trace!.steps.filter((s) => s.kind === 'fault')
      expect(faults.map((s) => s.fault?.code)).toEqual(['A', 'B', undefined])
      // The streamed one has a time; the reported ones do not.
      expect(faults[0].at).toBeDefined()
      expect(faults[1].at).toBeUndefined()
    })

    it('does not downgrade a failed turn to recovered', async () => {
      const respond = scripted(() => ({
        events: [
          { type: 'error', recoverable: false, fault: fault() },
          { type: 'done', errors: [fault({ code: 'LATE' })] },
        ],
      }))
      const { result } = setup(respond)
      act(() => result.current.send('q'))
      await idle(result)
      expect(result.current.messages[1].trace!.status).toBe('failed')
    })

    it('shows a responder that throws as an error in the conversation', async () => {
      const { result } = setup(scripted(() => ({ throws: new Error('kaput') })))
      act(() => result.current.send('q'))
      await idle(result)
      expect(result.current.messages[1].error).toMatchObject({
        message: 'kaput',
        code: 'RESPONDER_THREW',
        source: 'responder',
      })
      expect(result.current.messages[1].trace!.status).toBe('failed')
    })

    it('does the same for a thrown value that is not an Error', async () => {
      const { result } = setup(scripted(() => ({ throws: 'plain string' })))
      act(() => result.current.send('q'))
      await idle(result)
      expect(result.current.messages[1].error?.message).toBe('plain string')
    })

    it('treats a thrown abort as the reader stopping', async () => {
      const abort = new DOMException('Aborted', 'AbortError')
      const { result } = setup(scripted(() => ({ throws: abort })))
      act(() => result.current.send('q'))
      await idle(result)
      expect(result.current.messages[1]).toMatchObject({ stopped: true, streaming: false })
      expect(result.current.messages[1].trace!.status).toBe('stopped')
    })
  })

  describe('the queue', () => {
    it('holds a message written mid-answer and runs it afterwards, in order', async () => {
      const first = gate()
      const respond = scripted((prompt) =>
        prompt === 'one'
          ? { events: answer('1'), hold: first.promise }
          : { events: answer(`A:${prompt}`) },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      act(() => result.current.send('three'))

      expect(result.current.queue.map((q) => q.text)).toEqual(['two', 'three'])
      // Queued text is not in the transcript yet, so nothing in it can move.
      expect(result.current.messages.map((m) => m.content)).toEqual(['one', '1'])

      first.release()
      await idle(result)
      expect(respond.calls).toEqual(['one', 'two', 'three'])
      expect(result.current.queue).toEqual([])
      expect(result.current.messages.map((m) => m.content)).toEqual([
        'one',
        '1',
        'two',
        'A:two',
        'three',
        'A:three',
      ])
    })

    it('captures the current scope when a queued question starts', async () => {
      const first = gate()
      const before: AskedOverScope = { total: 12, chips: [], capturedAt: '2026-12-01T00:00:00Z' }
      const after: AskedOverScope = { ...before, total: 4 }
      const beforeCapture = vi.fn(() => before)
      const afterCapture = vi.fn(() => after)
      const respond = scripted((prompt) => (prompt === 'one' ? { hold: first.promise } : {}))
      const { result, rerender } = renderHook(
        ({ captureScope }) => useChat(respond, { captureScope }),
        { initialProps: { captureScope: beforeCapture } },
      )
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      expect(result.current.queue.map((item) => item.text)).toEqual(['two'])

      rerender({ captureScope: afterCapture })
      expect(beforeCapture).toHaveBeenCalledTimes(1)
      expect(afterCapture).not.toHaveBeenCalled()

      first.release()
      await idle(result)
      expect(afterCapture).toHaveBeenCalledTimes(1)
      expect(result.current.messages.filter((message) => message.role === 'user')).toMatchObject([
        { content: 'one', askedOver: before },
        { content: 'two', askedOver: after },
      ])
    })

    it('edits a queued message, and removes it when the text is cleared', async () => {
      const hold = gate()
      const { result } = setup(scripted(() => ({ hold: hold.promise })))
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      act(() => result.current.send('three'))
      const [two, three] = result.current.queue

      act(() => result.current.editQueued(two.id, '  second  '))
      expect(result.current.queue.map((q) => q.text)).toEqual(['second', 'three'])
      act(() => result.current.editQueued(three.id, ''))
      expect(result.current.queue.map((q) => q.text)).toEqual(['second'])
      hold.release()
      await idle(result)
    })

    it('keeps a queued message that has files when its text is cleared', async () => {
      const hold = gate()
      const { result } = setup(scripted(() => ({ hold: hold.promise })))
      const file = new File(['q3'], 'q3.pdf', { type: 'application/pdf' })
      const attachment = { name: file.name, size: file.size, type: file.type, file }
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two', { attachments: [attachment] }))
      const [two] = result.current.queue

      act(() => result.current.editQueued(two.id, '  '))
      expect(result.current.queue).toEqual([{ id: two.id, text: '', attachments: [attachment] }])
      hold.release()
      await idle(result)
      expect(result.current.messages.filter((message) => message.role === 'user')).toMatchObject([
        { content: 'one' },
        { content: '', attachments: [attachment] },
      ])
    })

    it('waits for the reader to finish editing the next message, then sends what they saved', async () => {
      const first = gate()
      const respond = scripted((prompt) =>
        prompt === 'one' ? { events: answer('1'), hold: first.promise } : { events: answer('x') },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      act(() => result.current.send('three'))
      const [two] = result.current.queue

      act(() => result.current.setEditingQueued(two.id))
      first.release()
      await idle(result)
      // The reply has ended and nothing was sent: the reader still has 'two' open.
      expect(respond.calls).toEqual(['one'])
      expect(result.current.queue.map((q) => q.text)).toEqual(['two', 'three'])
      expect(result.current.held).toBe(false)

      act(() => {
        result.current.editQueued(two.id, 'two, rewritten')
        result.current.setEditingQueued(null)
      })
      await waitFor(() => expect(respond.calls).toEqual(['one', 'two, rewritten', 'three']))
      await idle(result)
      expect(result.current.queue).toEqual([])
    })

    it('carries on with the original text when the edit is cancelled', async () => {
      const first = gate()
      const respond = scripted((prompt) =>
        prompt === 'one' ? { events: answer('1'), hold: first.promise } : { events: answer('x') },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      act(() => result.current.setEditingQueued(result.current.queue[0].id))
      first.release()
      await idle(result)
      expect(respond.calls).toEqual(['one'])

      act(() => result.current.setEditingQueued(null))
      await waitFor(() => expect(respond.calls).toEqual(['one', 'two']))
      await idle(result)
    })

    it('does not wait for an edit of a message that is not next', async () => {
      const first = gate()
      const respond = scripted((prompt) =>
        prompt === 'one' ? { events: answer('1'), hold: first.promise } : { events: answer('x') },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      act(() => result.current.send('three'))
      act(() => result.current.setEditingQueued(result.current.queue[1].id))
      first.release()
      await waitFor(() => expect(respond.calls).toEqual(['one', 'two']))
      // 'three' became next while still open, so now it waits.
      await idle(result)
      expect(result.current.queue.map((q) => q.text)).toEqual(['three'])
      act(() => result.current.setEditingQueued(null))
      await waitFor(() => expect(respond.calls).toEqual(['one', 'two', 'three']))
      await idle(result)
    })

    it('does not send in the gap when an editor closes and reopens in one commit', async () => {
      const first = gate()
      const respond = scripted((prompt) =>
        prompt === 'one' ? { events: answer('1'), hold: first.promise } : { events: answer('x') },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      const [two] = result.current.queue
      act(() => result.current.setEditingQueued(two.id))
      first.release()
      await idle(result)

      act(() => {
        result.current.setEditingQueued(null)
        result.current.setEditingQueued(two.id)
      })
      await Promise.resolve()
      expect(respond.calls).toEqual(['one'])
      act(() => result.current.setEditingQueued(null))
      await waitFor(() => expect(respond.calls).toEqual(['one', 'two']))
      await idle(result)
    })

    it('moves a queued message up, down, to the front or to an index, and ignores moves that go nowhere', async () => {
      const hold = gate()
      const { result } = setup(scripted(() => ({ hold: hold.promise })))
      act(() => result.current.send('run'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      for (const t of ['a', 'b', 'c', 'd']) act(() => result.current.send(t))
      const ids = Object.fromEntries(result.current.queue.map((q) => [q.text, q.id]))
      const order = () => result.current.queue.map((q) => q.text).join('')

      act(() => result.current.moveQueued(ids.c, 'up'))
      expect(order()).toBe('acbd')
      act(() => result.current.moveQueued(ids.c, 'down'))
      expect(order()).toBe('abcd')
      act(() => result.current.moveQueued(ids.d, 'front'))
      expect(order()).toBe('dabc')
      act(() => result.current.moveQueued(ids.d, 2.7))
      expect(order()).toBe('abdc')

      act(() => result.current.moveQueued(ids.a, 'up'))
      act(() => result.current.moveQueued(ids.c, 'down'))
      act(() => result.current.moveQueued(ids.a, 9))
      act(() => result.current.moveQueued(ids.a, -1))
      act(() => result.current.moveQueued(ids.a, 0))
      act(() => result.current.moveQueued(99999, 'front'))
      expect(order()).toBe('abdc')
      hold.release()
      await idle(result)
    })

    it('removes one message, or clears them all', async () => {
      const hold = gate()
      const { result } = setup(scripted(() => ({ hold: hold.promise })))
      act(() => result.current.send('run'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('a'))
      act(() => result.current.send('b'))
      act(() => result.current.removeQueued(result.current.queue[0].id))
      expect(result.current.queue.map((q) => q.text)).toEqual(['b'])
      act(() => result.current.clearQueue())
      expect(result.current.queue).toEqual([])
      hold.release()
      await idle(result)
    })
  })

  describe('stopping, holding and interrupting', () => {
    it('keeps the server’s id on an answer the reader stops', async () => {
      const hold = gate()
      const { result } = setup(
        scripted(() => ({
          events: [
            { type: 'server-id', serverId: 'resp_1' },
            { type: 'content', delta: 'half' },
          ],
          hold: hold.promise,
        })),
      )
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.messages[1]?.content).toBe('half'))
      act(() => result.current.stop())
      await idle(result)
      expect(result.current.messages[1]).toMatchObject({ serverId: 'resp_1', stopped: true })
    })

    it('stops the answer in progress, keeps what was said, and holds the queue', async () => {
      const hold = gate()
      const respond = scripted((prompt) =>
        prompt === 'one'
          ? { events: [{ type: 'content', delta: 'half an ans' }], hold: hold.promise }
          : { events: answer('2') },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.messages[1]?.content).toBe('half an ans'))
      act(() => result.current.send('two'))
      act(() => result.current.stop())
      await idle(result)

      expect(result.current.held).toBe(true)
      expect(result.current.messages[1]).toMatchObject({
        content: 'half an ans',
        stopped: true,
        streaming: false,
      })
      expect(result.current.messages[1].trace!.status).toBe('stopped')
      expect(result.current.queue.map((q) => q.text)).toEqual(['two'])
      expect(respond.calls).toEqual(['one'])

      act(() => result.current.resume())
      await waitFor(() => expect(respond.calls).toEqual(['one', 'two']))
      await idle(result)
      expect(result.current.held).toBe(false)
    })

    it('holds the queue without touching the answer in progress', async () => {
      const hold = gate()
      const respond = scripted((prompt) =>
        prompt === 'one' ? { events: answer('1'), hold: hold.promise } : { events: answer('2') },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      act(() => result.current.hold())
      hold.release()
      await idle(result)

      expect(result.current.messages[1].stopped).toBeUndefined()
      expect(respond.calls).toEqual(['one'])
      expect(result.current.queue).toHaveLength(1)
      act(() => result.current.resume())
      await waitFor(() => expect(respond.calls).toEqual(['one', 'two']))
      await idle(result)
    })

    it('answers a message now by interrupting the one running, ahead of the queue', async () => {
      const hold = gate()
      const respond = scripted((prompt) =>
        prompt === 'one' ? { events: answer('1'), hold: hold.promise } : { events: answer(prompt) },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('queued'))
      act(() => result.current.sendNow('urgent'))
      await waitFor(() => expect(respond.calls).toEqual(['one', 'urgent', 'queued']))
      await idle(result)
      expect(result.current.messages[1].stopped).toBe(true)
    })

    it('lets sendNow release a hold', async () => {
      const respond = scripted(() => ({ events: answer('ok') }))
      const { result } = setup(respond)
      act(() => result.current.hold())
      act(() => result.current.send('waits'))
      expect(respond.calls).toEqual([])
      act(() => result.current.sendNow('now'))
      await waitFor(() => expect(respond.calls).toEqual(['now', 'waits']))
      await idle(result)
      expect(result.current.held).toBe(false)
    })

    it('promotes a queued message and runs it now', async () => {
      const hold = gate()
      const respond = scripted((prompt) =>
        prompt === 'one' ? { events: answer('1'), hold: hold.promise } : { events: answer(prompt) },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('a'))
      act(() => result.current.send('b'))
      act(() => result.current.sendQueuedNow(result.current.queue[1].id))
      await waitFor(() => expect(respond.calls).toEqual(['one', 'b', 'a']))
      await idle(result)

      act(() => result.current.sendQueuedNow(123456))
      expect(respond.calls).toEqual(['one', 'b', 'a'])
    })
  })

  describe('steering', () => {
    it('passes trimmed guidance and the active signal to the responder without changing the queue', async () => {
      const first = gate()
      const steer = vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false)
      const respond = Object.assign(
        vi.fn(scripted((prompt) => (prompt === 'one' ? { hold: first.promise } : {}))),
        { steer },
      )
      const { result } = setup(respond)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('two'))
      const signal = respond.mock.calls[0][1]

      expect(result.current.steer?.('  Use the latest source  ')).toBe(true)
      expect(result.current.steer?.('Use yesterday’s source')).toBe(false)
      expect(steer.mock.calls).toEqual([
        ['Use the latest source', signal],
        ['Use yesterday’s source', signal],
      ])
      expect(signal.aborted).toBe(false)
      expect(result.current.queue.map((item) => item.text)).toEqual(['two'])
      expect(result.current.messages.filter((message) => message.role === 'user')).toMatchObject([
        { content: 'one' },
      ])

      first.release()
      await idle(result)
      expect(respond.mock.calls.map(([prompt]) => prompt)).toEqual(['one', 'two'])
    })

    it('rejects guidance while idle, with blank text, and after Stop', async () => {
      const pending = gate()
      const steer = vi.fn(() => true)
      const { result } = setup(
        Object.assign(
          scripted(() => ({ hold: pending.promise })),
          { steer },
        ),
      )

      expect(result.current.steer?.('Guide the reply')).toBe(false)
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      expect(result.current.steer?.('  ')).toBe(false)
      act(() => {
        result.current.stop()
        expect(result.current.steer?.('Guide the reply')).toBe(false)
      })
      await idle(result)
      expect(steer).not.toHaveBeenCalled()
    })
  })

  describe('chains', () => {
    it('collects steps while planning, then runs them in order and finishes', async () => {
      const respond = scripted(() => ({ events: answer('ok') }))
      const { result } = setup(respond)
      expect(result.current.chain.state).toBeNull()

      act(() => result.current.chain.start())
      act(() => result.current.chain.start())
      act(() => result.current.chain.add('step 1'))
      act(() => result.current.chain.add('step 2'))
      expect(result.current.chain.state).toEqual({ phase: 'planning' })
      expect(result.current.held).toBe(true)
      expect(result.current.queue.map((q) => q.text)).toEqual(['step 1', 'step 2'])
      expect(respond.calls).toEqual([])

      act(() => result.current.chain.run())
      expect(result.current.chain.state).toEqual({ phase: 'running', total: 2 })
      await waitFor(() => expect(result.current.chain.state).toBeNull())
      expect(respond.calls).toEqual(['step 1', 'step 2'])
      expect(result.current.held).toBe(false)
    })

    it('starts a chain when a step is added to none', () => {
      const { result } = setup(scripted())
      act(() => result.current.chain.add('first'))
      expect(result.current.chain.state).toEqual({ phase: 'planning' })
    })

    it('has nothing to run until there is a step', () => {
      const respond = scripted()
      const { result } = setup(respond)
      act(() => result.current.chain.run())
      expect(result.current.chain.state).toBeNull()
      act(() => result.current.chain.start())
      act(() => result.current.chain.run())
      expect(result.current.chain.state).toEqual({ phase: 'planning' })
    })

    it('counts a message added mid-run into the total', async () => {
      const hold = gate()
      const respond = scripted((prompt) =>
        prompt === 'step 1' ? { events: answer('1'), hold: hold.promise } : { events: answer('x') },
      )
      const { result } = setup(respond)
      act(() => result.current.chain.add('step 1'))
      act(() => result.current.chain.add('step 2'))
      act(() => result.current.chain.run())
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.send('extra'))
      expect(result.current.chain.state).toEqual({ phase: 'running', total: 3 })
      hold.release()
      await waitFor(() => expect(result.current.chain.state).toBeNull())
      expect(respond.calls).toEqual(['step 1', 'step 2', 'extra'])
    })

    it('keeps the steps, held, when building is cancelled', async () => {
      const respond = scripted(() => ({ events: answer('ok') }))
      const { result } = setup(respond)
      act(() => result.current.chain.add('step'))
      act(() => result.current.chain.cancel())
      expect(result.current.chain.state).toBeNull()
      expect(result.current.held).toBe(true)
      expect(result.current.queue).toHaveLength(1)
      act(() => result.current.resume())
      await waitFor(() => expect(respond.calls).toEqual(['step']))
      await idle(result)
    })

    it('releases the hold when an empty chain is cancelled, and ignores a cancel with no chain', () => {
      const { result } = setup(scripted())
      act(() => result.current.chain.cancel())
      act(() => result.current.chain.start())
      expect(result.current.held).toBe(true)
      act(() => result.current.chain.cancel())
      expect(result.current.held).toBe(false)
      expect(result.current.chain.state).toBeNull()
    })

    it('runs the rest when one step of a chain being built is run now', async () => {
      const respond = scripted(() => ({ events: answer('ok') }))
      const { result } = setup(respond)
      act(() => result.current.chain.add('a'))
      act(() => result.current.chain.add('b'))
      act(() => result.current.sendQueuedNow(result.current.queue[1].id))
      expect(result.current.chain.state).toEqual({ phase: 'running', total: 2 })
      await waitFor(() => expect(result.current.chain.state).toBeNull())
      expect(respond.calls).toEqual(['b', 'a'])
    })

    it('runs them on resume too', async () => {
      const respond = scripted(() => ({ events: answer('ok') }))
      const { result } = setup(respond)
      act(() => result.current.chain.add('a'))
      act(() => result.current.resume())
      expect(result.current.chain.state).toEqual({ phase: 'running', total: 1 })
      await waitFor(() => expect(result.current.chain.state).toBeNull())
      expect(respond.calls).toEqual(['a'])
    })
  })

  describe('retry and reset', () => {
    it('drops an answer and the question before it, and asks again', async () => {
      let n = 0
      const respond = scripted(() => ({ events: answer(`answer ${++n}`) }))
      const { result } = setup(respond)
      act(() => result.current.send('question'))
      await idle(result)
      const [user, assistant] = result.current.messages
      const askedId = user.id

      act(() => result.current.retry(assistant.id))
      await waitFor(() => expect(result.current.messages[1]?.content).toBe('answer 2'))
      await idle(result)
      expect(respond.calls).toEqual(['question', 'question'])
      expect(result.current.messages).toHaveLength(2)
      expect(result.current.messages[0].id).toBe(askedId)
      expect(result.current.messages[1].id).not.toBe(assistant.id)
    })

    it('does nothing for an answer it does not have, or one with no question before it', () => {
      const respond = scripted()
      const { result } = setup(respond)
      act(() => result.current.retry(424242))
      expect(respond.calls).toEqual([])
    })

    it('keeps a stopped reply’s surfaces and gives its retry a fresh set', async () => {
      const hold = gate()
      let attempt = 0
      const respond = scripted(() => ({
        events: [{ type: 'assistant-surface', surface: { surfaceId: `result-${++attempt}` } }],
        hold: attempt === 1 ? hold.promise : undefined,
      }))
      const { result } = setup(respond)
      act(() => result.current.send('Try this'))
      await waitFor(() => expect(result.current.messages[1]?.surfaceReferences).toHaveLength(1))

      act(() => result.current.stop())
      await idle(result)
      const stopped = result.current.messages[1]
      expect(stopped).toMatchObject({
        stopped: true,
        surfaceReferences: [{ surfaceId: 'result-1' }],
      })
      hold.release()

      act(() => result.current.retry(stopped.id))
      await idle(result)
      expect(result.current.messages).toHaveLength(2)
      expect(result.current.messages[1].id).not.toBe(stopped.id)
      expect(result.current.messages[1].surfaceReferences).toEqual([{ surfaceId: 'result-2' }])
    })

    it('ignores a late surface from an interrupted stream while starting the next reply', async () => {
      const late = gate()
      const respond: Responder = async function* (prompt) {
        if (prompt === 'first') {
          yield { type: 'assistant-surface', surface: { surfaceId: 'first-form' } }
          await late.promise
          yield { type: 'assistant-surface', surface: { surfaceId: 'late-form' } }
          return
        }
        yield { type: 'content', delta: 'Here is the new form.' }
        yield { type: 'assistant-surface', surface: { surfaceId: 'second-form' } }
        yield { type: 'done' }
      }
      const { result } = setup(respond)
      act(() => result.current.send('first'))
      await waitFor(() => expect(result.current.messages[1]?.surfaceReferences).toHaveLength(1))
      act(() => result.current.sendNow('second'))
      late.release()
      await idle(result)

      const replies = result.current.messages.filter((message) => message.role === 'assistant')
      expect(replies).toMatchObject([
        { content: '', stopped: true, surfaceReferences: [{ surfaceId: 'first-form' }] },
        { content: 'Here is the new form.', surfaceReferences: [{ surfaceId: 'second-form' }] },
      ])
    })

    it('clears the conversation, the queue and the chain', async () => {
      const hold = gate()
      const { result } = setup(scripted(() => ({ events: answer('x'), hold: hold.promise })))
      act(() => result.current.send('one'))
      await waitFor(() => expect(result.current.busy).toBe(true))
      act(() => result.current.chain.add('later'))
      act(() => result.current.reset())
      await idle(result)

      expect(result.current.messages).toEqual([])
      expect(result.current.queue).toEqual([])
      expect(result.current.chain.state).toBeNull()
      expect(result.current.held).toBe(false)
    })

    it('stops what is running when it is unmounted', async () => {
      const hold = gate()
      const signals: AbortSignal[] = []
      const respond: Responder = async function* (_prompt, signal) {
        signals.push(signal)
        yield { type: 'content', delta: 'x' }
        await hold.promise
      }
      const { result, unmount } = setup(respond)
      act(() => result.current.send('q'))
      await waitFor(() => expect(signals).toHaveLength(1))
      unmount()
      await waitFor(() => expect(signals[0].aborted).toBe(true))
      hold.release()
    })

    it('keeps the run going through the effects re-running at once, as StrictMode does', async () => {
      const signals: AbortSignal[] = []
      const respond: Responder = async function* (_prompt, signal) {
        signals.push(signal)
        await Promise.resolve()
        yield { type: 'content', delta: 'answer' }
      }
      const { result } = renderHook(
        () => {
          const chat = useChat(respond)
          const sent = useRef(false)
          useEffect(() => {
            if (sent.current) return
            sent.current = true
            chat.send('q')
          })
          return chat
        },
        { wrapper: StrictMode },
      )
      await waitFor(() => expect(result.current.busy).toBe(false))
      await waitFor(() => expect(result.current.messages[1]?.content).toBe('answer'))
      expect(signals[0].aborted).toBe(false)
    })

    it('takes new questions after being hidden mid-answer and shown again', async () => {
      const hold = gate()
      const respond: Responder = async function* (prompt) {
        yield { type: 'content', delta: `re ${prompt}` }
        if (prompt === 'first') await hold.promise
      }
      let chat!: ReturnType<typeof useChat>
      function Host() {
        chat = useChat(respond)
        return null
      }
      const tree = (mode: 'visible' | 'hidden') => (
        <Activity mode={mode}>
          <Host />
        </Activity>
      )
      const { rerender } = render(tree('visible'))
      act(() => chat.send('first'))
      await waitFor(() => expect(chat.messages[1]?.content).toBe('re first'))

      rerender(tree('hidden'))
      await act(async () => {})
      rerender(tree('visible'))
      await waitFor(() => expect(chat.busy).toBe(false))
      expect(chat.messages[1]).toMatchObject({ stopped: true, streaming: false })

      act(() => chat.send('second'))
      await waitFor(() => expect(chat.messages[3]?.content).toBe('re second'))
      hold.release()
    })
  })

  describe('retry while a chain is being built', () => {
    it('asks that question again alone and leaves the planned steps held', async () => {
      const asked: string[] = []
      const respond: Responder = async function* (prompt) {
        asked.push(prompt)
        yield { type: 'content', delta: `re ${prompt}` }
      }
      const { result } = renderHook(() => useChat(respond))
      act(() => result.current.send('first'))
      await waitFor(() => expect(result.current.busy).toBe(false))
      act(() => {
        result.current.chain.add('step one')
        result.current.chain.add('step two')
      })
      act(() => result.current.retry(result.current.messages[1].id))
      await waitFor(() => expect(asked).toEqual(['first', 'first']))
      await waitFor(() => expect(result.current.busy).toBe(false))
      expect(result.current.held).toBe(true)
      expect(result.current.chain.state).toEqual({ phase: 'planning' })
      expect(result.current.queue.map((q) => q.text)).toEqual(['step one', 'step two'])
    })
  })

  describe('conversationProps', () => {
    it('hands over the same state and actions under the names Conversation takes', () => {
      const { result } = setup(scripted())
      const chat = result.current

      expect(chat.conversationProps).toEqual({
        messages: chat.messages,
        busy: chat.busy,
        queue: chat.queue,
        held: chat.held,
        chain: chat.chain,
        onSubmit: chat.send,
        onSendNow: chat.sendNow,
        onSteer: undefined,
        onStop: chat.stop,
        onHold: chat.hold,
        onResume: chat.resume,
        onRetry: chat.retry,
        onVoteChange: chat.setVote,
        onSendQueuedNow: chat.sendQueuedNow,
        onEditQueued: chat.editQueued,
        onEditingQueued: chat.setEditingQueued,
        onMoveQueued: chat.moveQueued,
        onRemoveQueued: chat.removeQueued,
        onClearQueue: chat.clearQueue,
      })
    })

    it('offers steering only when the responder can', () => {
      const respond = Object.assign(scripted(), { steer: () => true })
      const { result } = setup(respond)

      expect(result.current.conversationProps.onSteer).toBe(result.current.steer)
      expect(result.current.steer).toBeTypeOf('function')
    })
  })
})
