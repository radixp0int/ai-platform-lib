import { describe, expect, it } from 'vitest'
import { CONVERSATIONS } from '../../fixtures/platform/conversations'
import { transcriptOf } from './chat-turns'

describe('saved transcript', () => {
  it('retains each answer’s saved feedback and server id', () => {
    const conversation = {
      ...CONVERSATIONS[0],
      turns: [
        { question: 'First?', answer: 'First.', serverId: 'answer-1', vote: 'up' as const },
        { question: 'Second?', answer: 'Second.', serverId: 'answer-2', vote: 'down' as const },
      ],
    }
    const messages = transcriptOf(conversation)
    expect(messages[1]).toMatchObject({ serverId: 'answer-1', vote: 'up' })
    expect(messages[3]).toMatchObject({ serverId: 'answer-2', vote: 'down' })
  })
})
