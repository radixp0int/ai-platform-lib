import type { Message } from './types'

/** What a block of an answer is, as far as the map is concerned. */
export type MapShape = 'p' | 'table' | 'chart' | 'code' | 'list' | 'quote'

/** What an answer mostly holds. `text` when it is only paragraphs. */
export type AnswerKind = 'text' | 'table' | 'chart' | 'code' | 'list' | 'quote'

/** One question and what answered it: a stop on the conversation map. */
export type MapTurn = {
  /** The question's message id. The thread marks that message with
   *  `data-message-id`, which is what the map scrolls to. */
  id: number
  question: string
  kind: AnswerKind
  /** The blocks of the answer in order, for drawing it in miniature. At most
   *  four, and never empty. */
  shapes: MapShape[]
  /** Epoch ms the answer started, when its turn carries a trace. */
  at?: number
}

/** The most blocks a turn is drawn with: past that they are only noise. */
const MAX_SHAPES = 4

/** Splits markdown into blocks at blank lines, keeping a fenced block whole. */
function blocksOf(markdown: string): string[] {
  const blocks: string[] = []
  let current: string[] = []
  let fenced = false
  const flush = () => {
    if (current.length > 0) blocks.push(current.join('\n'))
    current = []
  }
  for (const line of markdown.split('\n')) {
    if (/^\s*```/.test(line)) {
      // Opening a fence starts a block of its own; closing one ends it.
      if (!fenced) flush()
      current.push(line)
      if (fenced) flush()
      fenced = !fenced
      continue
    }
    if (!fenced && line.trim() === '') flush()
    else current.push(line)
  }
  flush()
  return blocks
}

function shapeOf(block: string): MapShape {
  const lines = block.split('\n')
  const first = lines[0]!.trim()
  if (first.startsWith('```')) return first.slice(3).trim().startsWith('chart') ? 'chart' : 'code'
  if (
    lines.length > 1 &&
    /^\|.*\|$/.test(first) &&
    /^\|?[\s:|-]*-[\s:|-]*\|?$/.test(lines[1]!.trim())
  )
    return 'table'
  if (lines.every((l) => /^\s*([-*+]|\d+[.)])\s/.test(l))) return 'list'
  if (lines.every((l) => l.trimStart().startsWith('>'))) return 'quote'
  return 'p'
}

/** Which of an answer's blocks decides what it is called: the richest wins. */
const RANK: Exclude<MapShape, 'p'>[] = ['chart', 'table', 'code', 'list', 'quote']

/** The shapes of an answer's markdown, in order. Never empty. */
export function shapesOf(markdown: string): MapShape[] {
  const shapes = blocksOf(markdown).map(shapeOf)
  return shapes.length === 0 ? ['p'] : shapes.slice(0, MAX_SHAPES)
}

/** What an answer mostly holds: its richest block, or `text`. */
export function answerKind(shapes: MapShape[]): AnswerKind {
  return RANK.find((kind) => shapes.includes(kind)) ?? 'text'
}

/**
 * The stops on the conversation map: each question the reader asked, with what
 * came back for it. A turn is a user message and the assistant messages after
 * it, up to the next question. Assistant messages before the first question
 * belong to no turn.
 */
export function mapTurns(messages: Message[]): MapTurn[] {
  const turns: MapTurn[] = []
  let answer = ''
  let startedAt: number | undefined
  const close = () => {
    const turn = turns[turns.length - 1]
    if (!turn) return
    turn.shapes = shapesOf(answer)
    turn.kind = answerKind(turn.shapes)
    turn.at = startedAt
  }
  for (const m of messages) {
    if (m.role === 'user') {
      close()
      turns.push({ id: m.id, question: m.content, kind: 'text', shapes: ['p'] })
      answer = ''
      startedAt = undefined
    } else if (turns.length > 0) {
      answer += (answer ? '\n\n' : '') + m.content
      startedAt ??= m.trace?.startedAt
    }
  }
  close()
  return turns
}
