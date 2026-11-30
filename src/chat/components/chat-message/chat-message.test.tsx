import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Message } from '../../engine/types'
import { ChatMessage } from './chat-message'

const answer: Message = {
  id: 1,
  role: 'assistant',
  content: 'The pricing sheets API has failed since 04:10.',
  trace: { status: 'ok', startedAt: 0, ms: 6_200, steps: [] },
}

describe('ChatMessage, the row under an answer', () => {
  it('keeps the turn’s details when the action buttons are off', () => {
    render(<ChatMessage message={answer} showActions={false} />)
    expect(screen.queryByRole('button', { name: 'Copy response' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Good response' })).toBeNull()
    expect(screen.getByRole('button', { name: /6\.2s/ })).toBeTruthy()
  })

  it('draws no row for an answer with neither', () => {
    render(<ChatMessage message={{ ...answer, trace: undefined }} showActions={false} />)
    expect(screen.queryAllByRole('button')).toEqual([])
  })
})
