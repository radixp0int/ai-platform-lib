import type { ConversationMapLabels } from './types'

/** `ConversationMap`'s English wording; spread it and replace what you need. */
export const DEFAULT_MAP_LABELS: ConversationMapLabels = {
  name: 'Conversation map',
  handleOpen: 'Conversation map. Click to keep it open.',
  handlePinned: 'Conversation map, kept open. Click to minimize.',
  keepOpen: 'Click to keep open',
  minimize: 'Minimize the conversation map',
  outlineTitle: 'In this chat',
  outlineCount: (count) => `${count} ${count === 1 ? 'question' : 'questions'} · pick one to jump`,
  showOutline: 'Show the outline',
  minimizeOutline: 'Minimize the outline',
  question: (index, total) => `Question ${index} of ${total}`,
  answer: (kind) => `Answer: ${kind}`,
  kinds: {
    text: 'text',
    table: 'table',
    chart: 'chart',
    code: 'code',
    list: 'list',
    quote: 'quote',
  },
}

/** The time of an answer, as the reader's clock writes it. */
export function timeOf(at: number | undefined): string | undefined {
  return at === undefined
    ? undefined
    : new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

/** "09:31 · Chart": the line under a question in the outline. */
export function metaOf(
  turn: { at?: number; kind: keyof ConversationMapLabels['kinds'] },
  labels: ConversationMapLabels,
): string {
  const kind = labels.kinds[turn.kind]
  return [timeOf(turn.at), kind.charAt(0).toUpperCase() + kind.slice(1)].filter(Boolean).join(' · ')
}
