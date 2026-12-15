import { describe, expect, it } from 'vitest'
import { questionBefore } from './thread'
import type { Message } from './types'

const thread: Message[] = [
  { id: 1, role: 'assistant', content: 'Hello.' },
  { id: 2, role: 'user', content: 'First?' },
  { id: 3, role: 'assistant', content: 'One.' },
  { id: 4, role: 'user', content: 'Second?' },
  { id: 5, role: 'assistant', content: 'Two.' },
]

describe('questionBefore', () => {
  it('finds the nearest question before an answer', () => {
    expect(questionBefore(thread, 2)?.content).toBe('First?')
    expect(questionBefore(thread, 4)?.content).toBe('Second?')
  })

  it('finds none for an answer nothing was asked before', () => {
    expect(questionBefore(thread, 0)).toBeUndefined()
  })
})
