import { describe, expect, it } from 'vitest'
import { answerKind, mapTurns, shapesOf } from './conversation-map'
import type { Message } from './types'

describe('shapesOf', () => {
  it('reads paragraphs, lists, quotes, tables, code and charts in order', () => {
    const md = [
      'A paragraph.',
      '',
      '- one\n- two',
      '',
      '> quoted',
      '',
      '| a | b |\n| - | - |\n| 1 | 2 |',
      '',
      '```ts\nconst a = 1\n\nconst b = 2\n```',
    ].join('\n')
    expect(shapesOf(md)).toEqual(['p', 'list', 'quote', 'table'])
  })

  it('keeps a fence whole, blank lines and all, and tells a chart from code', () => {
    expect(shapesOf('```ts\na\n\nb\n```')).toEqual(['code'])
    expect(shapesOf('```chart\n{}\n```')).toEqual(['chart'])
  })

  it('is never empty', () => {
    expect(shapesOf('')).toEqual(['p'])
  })
})

describe('answerKind', () => {
  it('names the richest block, and text when there is none', () => {
    expect(answerKind(['p', 'list', 'chart'])).toBe('chart')
    expect(answerKind(['p', 'code', 'list'])).toBe('code')
    expect(answerKind(['p', 'p'])).toBe('text')
  })
})

describe('mapTurns', () => {
  const user = (id: number, content: string): Message => ({ id, role: 'user', content })
  const bot = (id: number, content: string, startedAt?: number): Message => ({
    id,
    role: 'assistant',
    content,
    trace: startedAt === undefined ? undefined : ({ startedAt } as Message['trace']),
  })

  it('makes one turn per question, from the answers that follow it', () => {
    const turns = mapTurns([
      bot(0, 'Hello, a greeting before any question.'),
      user(1, 'First?'),
      bot(2, 'Part one.', 1000),
      bot(3, '| a |\n| - |\n| 1 |'),
      user(4, 'Second?'),
      bot(5, '- x\n- y'),
    ])
    expect(turns.map((t) => [t.id, t.question, t.kind, t.at])).toEqual([
      [1, 'First?', 'table', 1000],
      [4, 'Second?', 'list', undefined],
    ])
  })

  it('draws an unanswered question as one paragraph', () => {
    expect(mapTurns([user(1, 'Anyone?')])).toEqual([
      { id: 1, question: 'Anyone?', kind: 'text', shapes: ['p'], at: undefined },
    ])
  })

  it('has no turns before the first question', () => {
    expect(mapTurns([bot(0, 'Hi')])).toEqual([])
  })
})
