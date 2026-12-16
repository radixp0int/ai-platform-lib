import { describe, expect, it } from 'vitest'
import {
  conversationDiagnostics,
  conversationText,
  type ConversationTranscript,
} from './transcript'

const date = new Date('2026-12-16T14:00:00Z')
const transcript: ConversationTranscript = {
  title: 'Private title',
  conversationId: 'c-654',
  messages: [
    { id: 1, role: 'user', content: 'Private question' },
    {
      id: 2,
      role: 'assistant',
      serverId: 's-879',
      content: 'Private answer [1]',
      thinking: 'Secret reasoning',
      sources: [
        {
          id: 1,
          title: 'Private document',
          markdown: 'Secret excerpt',
          url: 'https://example.com/?token=secret',
        },
        { id: 2, title: 'Secret unused reference', markdown: '', used: false },
      ],
      tools: [
        {
          toolCallId: 'secret',
          name: 'sync',
          status: 'failed',
          input: { password: 'secret' },
          output: 'secret',
          error: 'secret',
        },
      ],
      trace: {
        status: 'recovered',
        startedAt: 1000,
        ms: 120,
        model: 'model-1',
        tokens: 32,
        steps: [
          { id: 'secret', label: 'Secret tool details', kind: 'tool', at: 10, ms: 50 },
          {
            id: 'secret',
            label: 'Secret fault',
            kind: 'fault',
            fault: { code: 'TIMEOUT', message: 'secret', detail: { token: 'secret' } },
          },
        ],
      },
    },
    { id: 3, role: 'assistant', content: '', error: { message: 'Secret error', code: 'FAILED' } },
    { id: 4, role: 'assistant', content: 'Partial', stopped: true },
  ],
}

describe('Conversation exports', () => {
  it('copies visible turns and cited titles in order without raw source or tool data', () => {
    const text = conversationText(transcript, date)
    expect(text).toContain(
      'You\nPrivate question\n\nAssistant\nPrivate answer [1]\nSources\n[1] Private document',
    )
    expect(text).toContain('Response failed.')
    expect(text).toContain('Partial\nResponse stopped.')
    expect(text).not.toMatch(/secret|s-879|c-654/i)
  })

  it('includes only diagnostic fields, even on failure', () => {
    const report = conversationDiagnostics(transcript, date)
    expect(report).toMatchObject({ conversationId: 'c-654', exportedAt: date.toISOString() })
    expect(report.messages[1]).toMatchObject({
      serverId: 's-879',
      status: 'recovered',
      tools: [{ name: 'sync', status: 'failed' }],
      trace: {
        startedAt: 1000,
        ms: 120,
        model: 'model-1',
        tokens: 32,
        steps: [
          { kind: 'tool', at: 10, ms: 50 },
          { kind: 'fault', errorCode: 'TIMEOUT' },
        ],
      },
    })
    expect(report.messages[2]).toMatchObject({ status: 'failed', errorCode: 'FAILED' })
    expect(JSON.stringify(report)).not.toMatch(/secret|private|partial/i)
  })
})
