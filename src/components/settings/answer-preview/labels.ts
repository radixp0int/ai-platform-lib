import type { AnswerPreviewLabels } from '../types'

/** The preview's English. Spread it to change a few words and keep the rest. */
export const DEFAULT_ANSWER_PREVIEW_LABELS: AnswerPreviewLabels = {
  reasoning: 'Thought for 4s',
  tool: 'sync_log.read',
  answerLead: 'The pricing sheets API has failed since 04:10 on Nov 23',
  answerRest: '. Its 86 documents still answer questions.',
  marker: '[1]',
  source: '1 · Ingestion sync log',
  sourcesName: 'Sources',
  actionsName: 'Message actions',
  copy: 'Copy',
  regenerate: 'Regenerate',
  goodAnswer: 'Good answer',
  badAnswer: 'Bad answer',
  turnDetails: 'Answered in 6.2s · 3 steps',
  followupsName: 'Suggested follow-ups',
  followups: ['Who owns it?', 'Draft a note to renew the key'],
}
