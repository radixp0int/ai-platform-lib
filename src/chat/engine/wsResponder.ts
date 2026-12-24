// A Responder backed by the mock WebSocket server in ../chat-ws-server.
//
// Each send() opens a fresh socket, sends {type:'chat', prompt}, and yields
// ChatEvents translated from the wire protocol until the stream finishes.
// Aborting (or the consumer breaking out of the loop) closes the socket,
// which the server treats as a cancel. Failures never throw — they surface
// as {type:'error'} events so the UI renders them in the conversation.

import type { ChatEvent, Responder } from './chatEngine'
import type { WSEvent } from './wsProtocol'

/** Wire event → UI event. Returns the translated events (possibly none). */
function translate(event: WSEvent): ChatEvent[] {
  switch (event.type) {
    case 'thinking':
      return [{ type: 'thinking', delta: event.text }]
    case 'thought':
      return [{ type: 'thinking-done', fullText: event.text }]
    case 'token':
      return [{ type: 'content', delta: event.text }]
    case 'summary': {
      // Citations (and their source highlights) ride in on the summary;
      // surface them before closing the turn.
      const events: ChatEvent[] = []
      if (event.sources?.length)
        events.push({ type: 'sources', sources: event.sources, highlights: event.highlights })
      events.push({
        type: 'done',
        fullText: event.text,
        model: event.model,
        tokens: event.tokens,
        // Faults the server tallied rather than streamed. `type` isn't part of
        // the fault shape, and `recoverable` rides alongside it on the client.
        errors: event.errors?.map(({ recoverable: _r, ...fault }) => fault),
      })
      // Follow-ups come after done — they belong to the finished answer.
      if (event.followups?.length) events.push({ type: 'followups', items: event.followups })
      return events
    }
    case 'tool': {
      const { name, toolCallId, status, input, output, error } = event
      return [{ type: 'tool', toolCall: { name, toolCallId, status, input, output, error } }]
    }
    case 'error': {
      // Everything but the envelope and `recoverable` is the fault itself, so
      // `code`/`source`/`count`/`detail` all survive to the UI.
      const { type: _t, streamId: _s, timestamp: _ts, recoverable, ...fault } = event
      return [{ type: 'error', fault, recoverable }]
    }
    default:
      return []
  }
}

/**
 * The part of a WebSocket the responder uses. The browser's own satisfies it;
 * so does anything that speaks the wire protocol without a network — a test
 * double, or the simulated server the stories run on.
 */
export type ChatSocket = Pick<
  WebSocket,
  'readyState' | 'send' | 'close' | 'onopen' | 'onmessage' | 'onerror' | 'onclose'
>

export type WsResponderOptions = {
  /**
   * What the turn says when the server cannot be reached, as a string or from
   * the URL tried. The default is a note for whoever runs the demo server
   * (it names `npm run dev` in `chat-ws-server`), which a product should
   * replace with words for its own readers.
   */
  unreachableMessage?: string | ((url: string) => string)
  /**
   * Where the answer's id sits in a frame, for `Message.serverId` and the
   * feedback on it. Called with every frame the server sends; return the id, or
   * nothing for a frame that has none. The default is the frame's `streamId`,
   * which every frame carries.
   *
   * A server that names the answer on its `summary` frame, rather than in
   * `streamId`, says so here, and the id arrives with the summary:
   *
   *     serverId: (frame) =>
   *       frame.type === 'summary' ? (frame as { answerId?: string }).answerId : undefined
   *
   * An id is announced when it first appears and again if a later frame gives
   * a different one, so the last one named wins. A reader that names nothing
   * until the summary leaves a stopped answer without an id.
   */
  serverId?: (frame: WSEvent) => string | undefined
}

/**
 * A `Responder` that streams each reply over a WebSocket at `url`.
 *
 * @param connect Opens the socket. Defaults to the browser's `WebSocket`;
 *   pass your own to add auth to the handshake, or to stand in for the server.
 */
export function createWsResponder(
  url: string,
  connect: (url: string) => ChatSocket = (to) => new WebSocket(to),
  {
    unreachableMessage,
    serverId: readServerId = (frame) => frame.streamId,
  }: WsResponderOptions = {},
): Responder {
  return async function* respond(prompt, signal, options) {
    if (options?.attachments?.length) {
      yield {
        type: 'error',
        fault: {
          message: 'This connection does not support attachments.',
          code: 'ATTACHMENTS_UNSUPPORTED',
          source: 'transport',
        },
        recoverable: false,
      }
      return
    }
    const socket = connect(url)

    // Push queue bridging socket callbacks to the pull-based generator.
    const queue: ChatEvent[] = []
    let finished = false
    let named: string | undefined
    let wake = () => {}
    const push = (...events: ChatEvent[]) => {
      queue.push(...events)
      wake()
    }
    const finish = () => {
      finished = true
      wake()
    }

    socket.onmessage = (msg: MessageEvent) => {
      if (finished || signal.aborted) return
      let event: WSEvent
      try {
        event = JSON.parse(msg.data as string) as WSEvent
      } catch {
        return
      }
      // Hand the answer's id over ahead of the frame that carries it, to go
      // back with feedback on the answer. By default that is every frame's
      // `streamId`, so once, ahead of the first. A different id from a later
      // frame replaces it.
      const id = readServerId(event)
      if (id && id !== named) {
        named = id
        push({ type: 'server-id', serverId: id })
      }
      push(...translate(event))
      // summary and fatal error both end the response.
      if (event.type === 'summary' || (event.type === 'error' && !event.recoverable)) finish()
    }
    socket.onerror = () => {
      if (finished || signal.aborted) return
      if (socket.readyState !== WebSocket.OPEN) {
        push({
          type: 'error',
          fault: {
            message:
              typeof unreachableMessage === 'function'
                ? unreachableMessage(url)
                : (unreachableMessage ??
                  `Demo server not reachable at ${url}. Start it with \`npm run dev\` in chat-ws-server.`),
            code: 'SOCKET_UNREACHABLE',
            source: 'transport',
          },
          recoverable: false,
        })
      } else {
        push({
          type: 'error',
          fault: {
            message: 'The connection failed before the response finished.',
            code: 'SOCKET_ERROR',
            source: 'transport',
          },
          recoverable: false,
        })
      }
      finish()
    }
    socket.onclose = () => {
      if (!finished && !signal.aborted) {
        push({
          type: 'error',
          fault: {
            message: 'The connection closed before the response finished.',
            code: 'SOCKET_CLOSED',
            source: 'transport',
          },
          recoverable: false,
        })
      }
      finish()
    }
    socket.onopen = () => socket.send(JSON.stringify({ type: 'chat', prompt }))

    const onAbort = () => finish()
    signal.addEventListener('abort', onAbort, { once: true })

    try {
      while (true) {
        while (queue.length) {
          const next = queue.shift()
          if (next) yield next
        }
        if (finished || signal.aborted) return
        await new Promise<void>((resolve) => {
          wake = resolve
        })
        wake = () => {}
      }
    } finally {
      // Runs on abort, on generator.return() from a consumer break, and on
      // normal completion — the socket never outlives the response.
      signal.removeEventListener('abort', onAbort)
      socket.onclose = null
      socket.close()
    }
  }
}
