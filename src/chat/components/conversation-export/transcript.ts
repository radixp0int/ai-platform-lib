import { citedSources } from '../../engine/citations'
import type { Message } from '../../engine/types'

/** Every way a conversation can be exported. */
export const EXPORT_FORMATS = ['pdf', 'copy', 'diagnostics'] as const
export type ConversationExportFormat = (typeof EXPORT_FORMATS)[number]

export type ConversationTranscript = {
  /** The conversation's title, used in the printout and file names. */
  title: string
  /** The saved conversation's opaque identifier, when available. */
  conversationId?: string
  /** Pass only the messages and fields this viewer may see. */
  messages: readonly Message[]
}

export function transcriptEntries(messages: readonly Message[]) {
  return messages.map((message) => ({
    role: message.role,
    text: message.content,
    note: message.error ? 'Response failed.' : message.stopped ? 'Response stopped.' : undefined,
    sources: citedSources(message.sources).map(({ id, title }) => `[${id}] ${title}`),
  }))
}

export function conversationText({ title, messages }: ConversationTranscript, date: Date) {
  return [
    title,
    `Exported ${date.toLocaleString()}`,
    ...transcriptEntries(messages).map(({ role, text, note, sources }) =>
      [
        role === 'user' ? 'You' : 'Assistant',
        text,
        note,
        ...(sources.length ? ['Sources', ...sources] : []),
      ]
        .filter(Boolean)
        .join('\n'),
    ),
  ].join('\n\n')
}

// Diagnostics use an explicit field list. In particular, never serialize a message,
// tool, trace step or fault wholesale, even if a future responder adds fields.
export function conversationDiagnostics(
  { conversationId, messages }: ConversationTranscript,
  date: Date,
) {
  return {
    exportedAt: date.toISOString(),
    conversationId,
    messages: messages.map(({ id, serverId, role, stopped, error, trace, tools }) => ({
      id,
      serverId,
      role,
      status: error ? 'failed' : stopped ? 'stopped' : trace?.status,
      errorCode: error?.code,
      tools: tools?.map(({ name, status }) => ({ name, status })),
      trace: trace && {
        startedAt: trace.startedAt,
        ms: trace.ms,
        model: trace.model,
        tokens: trace.tokens,
        steps: trace.steps.map(({ kind, at, ms, fault }) => ({
          kind,
          at,
          ms,
          errorCode: fault?.code,
          count: fault?.count,
        })),
      },
    })),
  }
}

export function downloadDiagnostics(transcript: ConversationTranscript, date: Date) {
  const json = JSON.stringify(conversationDiagnostics(transcript, date), null, 2)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.download = `chat-diagnostics-${date.toISOString().slice(0, 10)}.json`
  link.href = url
  try {
    link.click()
  } finally {
    // Let the browser start reading the blob before releasing it.
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
