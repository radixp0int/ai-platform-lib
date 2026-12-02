import { describe, expect, it } from 'vitest'
import { applyFeatureGate, MESSAGE_FEATURE_FIELDS } from './featureGate'
import type { Message } from './types'

const user: Message = { id: 1, role: 'user', content: 'hi' }
const assistant: Message = {
  id: 2,
  role: 'assistant',
  content: 'hello',
  thinking: 'hmm',
  thinkingActive: false,
  thinkingSec: 3,
  tools: [{ toolCallId: 't', name: 'x', status: 'completed' }],
  sources: [{ id: 1, title: 'Doc', markdown: '# Doc' }],
  highlights: [],
  followups: ['more?'],
  error: { message: 'kept' },
}
const messages = [user, assistant]

describe('applyFeatureGate', () => {
  it('returns the same array when nothing is switched off', () => {
    expect(applyFeatureGate(messages, { thinking: true, tools: true })).toBe(messages)
    expect(applyFeatureGate(messages, {})).toBe(messages)
  })

  it('strips the fields a switched-off feature owns, from assistant messages only', () => {
    const out = applyFeatureGate(messages, { thinking: false })
    expect(out[0]).toBe(user)
    expect(out[1]).toMatchObject({ content: 'hello', tools: assistant.tools })
    expect(out[1]).not.toHaveProperty('thinking')
    expect(out[1]).not.toHaveProperty('thinkingActive')
    expect(out[1]).not.toHaveProperty('thinkingSec')
    // The original is untouched.
    expect(assistant.thinking).toBe('hmm')
  })

  it('takes a source’s highlights with it', () => {
    const out = applyFeatureGate(messages, { sources: false })
    expect(out[1]).not.toHaveProperty('sources')
    expect(out[1]).not.toHaveProperty('highlights')
    expect(out[1]).toHaveProperty('tools')
  })

  it('never strips an error', () => {
    const everything = Object.fromEntries(
      Object.keys(MESSAGE_FEATURE_FIELDS).map((id) => [id, false]),
    )
    const out = applyFeatureGate(messages, everything)
    expect(out[1]).toMatchObject({ content: 'hello', error: { message: 'kept' } })
    expect(out[1]).not.toHaveProperty('followups')
    expect(out[1]).not.toHaveProperty('tools')
  })

  it('uses the field map it is given', () => {
    const out = applyFeatureGate(messages, { custom: false }, { custom: ['content'] })
    expect(out[1]).not.toHaveProperty('content')
    expect(out[1]).toHaveProperty('thinking')
  })

  it('treats a feature in the map with no fields as nothing to strip', () => {
    expect(applyFeatureGate(messages, { actions: false }, { actions: [] })[1]).toEqual(assistant)
  })
})
