// What the simulated server says. A scenario is a script in the server's own
// terms — reasoning, tool calls, an answer, an error — which
// ./simulatedNetwork.ts plays as wire events.
//
// The shapes and the prompt keywords follow the mock WebSocket server
// (chat-ws-server), so a story behaves the way the demo app does when it is
// pointed at that server.
import type { CannedTurn } from '../engine/chatEngine'
import type { ToolStatus, WSHighlight, WSSource, WSTurnError } from '../engine/wsProtocol'
import { cannedTurns } from './cannedTurns'

/** One step of a scenario, in the order it plays out. */
export type ScenarioStep =
  | { kind: 'thinking'; text: string }
  | {
      kind: 'tool'
      name: string
      input?: Record<string, unknown>
      /** How the call ends. Defaults to 'completed'. */
      outcome?: Exclude<ToolStatus, 'started'>
      output?: unknown
      error?: string
      /** How long the tool "runs" between started and its outcome. */
      durationMs?: number
    }
  | {
      kind: 'answer'
      text: string
      sources?: WSSource[]
      highlights?: WSHighlight[]
      followups?: string[]
      /** Problems reported with the finished answer rather than as they happen. */
      errors?: WSTurnError[]
      model?: string
      tokens?: number
    }
  | ({ kind: 'error' } & WSTurnError)

export type Scenario = ScenarioStep[]

/** Three tool calls, each led in by a line of reasoning, then the answer. */
const toolHeavy: Scenario = [
  {
    kind: 'thinking',
    text: 'The user wants a picture of how support is doing, and I should not lean on figures that could be a week stale. I will start with the headline numbers.',
  },
  {
    kind: 'tool',
    name: 'get_ticket_volume',
    input: { queues: ['priority', 'standard'], window: '1M' },
    output: { opened: 1240, closed: 1196, as_of: '2026-07-15' },
    durationMs: 900,
  },
  {
    kind: 'thinking',
    text: 'Volume alone does not tell the whole story. I should see how reply times moved over the same window.',
  },
  {
    kind: 'tool',
    name: 'get_reply_times',
    input: { queues: ['priority', 'standard'], window: '1M' },
    output: { priority: { median_minutes: 130 }, standard: { median_minutes: 1140 } },
    durationMs: 1100,
  },
  {
    kind: 'thinking',
    text: 'Both are inside their targets. Before I lean on that, I want the current queue mix rather than a guess at it.',
  },
  {
    kind: 'tool',
    name: 'get_queue_mix',
    input: { team: 'support' },
    output: { orders_pct: 62, access_pct: 33, other_pct: 5, last_updated: '2026-07-01' },
    durationMs: 750,
  },
  {
    kind: 'answer',
    text: 'Here is where support stands as of yesterday’s close.\n\n**1,240** tickets were opened over the past month and **1,196** closed, so the backlog grew by 44. The median first reply on priority tickets is **2h 10m**, inside the 4-hour target, and standard tickets are inside theirs.\n\nThe queue is 62% orders, 33% access and 5% everything else, close to the usual mix. There is no urgency to add cover.',
    followups: ['What would moving two people to access tickets change?', 'Show me last month'],
    model: 'acme-sim',
    tokens: 412,
  },
]

/** A live price fails and a cached one answers; the model works around it. */
const toolFailure: Scenario = [
  {
    kind: 'thinking',
    text: 'A current price needs the supplier’s live list. I will try that first.',
  },
  {
    kind: 'tool',
    name: 'live_price',
    input: { sku: 'CTN-40', source: 'supplier' },
    outcome: 'failed',
    error: 'Upstream timed out after 5s',
    durationMs: 1200,
  },
  {
    kind: 'thinking',
    text: 'The live list timed out. The cached price is a few hours old, which is fine for this question as long as I say so.',
  },
  {
    kind: 'tool',
    name: 'cached_price',
    input: { sku: 'CTN-40' },
    output: { unit_price: 0.84, as_of: '2026-07-15T16:00:00-04:00' },
    durationMs: 500,
  },
  {
    kind: 'answer',
    text: 'The live price list did not answer, so this is **yesterday’s price**: carton CTN-40 was $0.84 each.\n\nThat is recent enough to plan an order, and not recent enough to confirm one.',
    followups: ['Try the live price again'],
    model: 'acme-sim',
    tokens: 188,
  },
]

/** Two tools succeed, the answer starts, and the server gives up for good. */
const fatalError: Scenario = [
  {
    kind: 'thinking',
    text: 'I need the open tickets and the close rate before I can compare them.',
  },
  {
    kind: 'tool',
    name: 'get_open_tickets',
    input: { queue: 'priority' },
    output: { open: 128 },
    durationMs: 700,
  },
  {
    kind: 'tool',
    name: 'get_close_rate',
    input: { window: '90d' },
    output: { closed_per_day: 21 },
    durationMs: 700,
  },
  { kind: 'answer', text: 'The open tickets would take roughly 6 days to clear, which is' },
  {
    kind: 'error',
    message: 'The model stopped responding.',
    code: 'UPSTREAM_UNAVAILABLE',
    source: 'model',
    recoverable: false,
  },
]

/** A good answer from a server that had a bad time producing it. */
const degraded: Scenario = [
  {
    kind: 'thinking',
    text: 'I will search the policy library, then rank what comes back before quoting from it.',
  },
  {
    kind: 'tool',
    name: 'search_policies',
    input: { query: 'first reply target' },
    output: { hits: 6, index: 'fallback' },
    durationMs: 900,
  },
  {
    kind: 'error',
    message: 'Search fell back to the secondary index',
    code: 'SEARCH_FALLBACK',
    source: 'retrieval',
    recoverable: true,
  },
  {
    kind: 'tool',
    name: 'rerank',
    input: { top_k: 6 },
    outcome: 'failed',
    error: 'Reranker unavailable',
    durationMs: 600,
  },
  {
    kind: 'answer',
    text: 'The response policy sets a first-reply target of **4 hours** for priority tickets.\n\nI found that in the policy library, though the search ran on the secondary index and the results were not reranked, so treat the wording as accurate and the choice of passage as second best.',
    errors: [
      {
        message: 'Search fell back to the secondary index',
        code: 'SEARCH_FALLBACK',
        source: 'retrieval',
        recoverable: true,
      },
      {
        message: 'Results were not reranked',
        code: 'RERANK_SKIPPED',
        source: 'retrieval',
        count: 2,
        recoverable: true,
      },
    ],
    followups: ['Run that search again'],
    model: 'acme-sim',
    tokens: 231,
  },
]

/**
 * A canned turn in wire terms: reasoning, then the answer. A scripted fault
 * splits the answer in two with an error event between the halves — which
 * ends the turn there when it is fatal.
 */
function fromCanned(turn: CannedTurn): Scenario {
  const answer = {
    sources: turn.sources,
    highlights: turn.highlights,
    followups: turn.followups,
    errors: turn.errors?.map((fault) => ({ ...fault, recoverable: true })),
    model: turn.model,
    tokens: turn.tokens,
  }
  const steps: Scenario = [{ kind: 'thinking', text: turn.thinking }]
  if (!turn.fault) return [...steps, { kind: 'answer', text: turn.content, ...answer }]

  const { at, fatal, ...fault } = turn.fault
  const words = turn.content.split(/(?<=\s)/)
  const cut = Math.floor(words.length * at)
  return [
    ...steps,
    { kind: 'answer', text: words.slice(0, cut).join('') },
    { kind: 'error', ...fault, recoverable: !fatal },
    { kind: 'answer', text: words.slice(cut).join(''), ...answer },
  ]
}

const onDemand = cannedTurns.filter((turn) => turn.match)
const cycle = cannedTurns.filter((turn) => !turn.match).map(fromCanned)

/**
 * A server's worth of scenarios. Keywords in the prompt pick one on cue — the
 * first match wins — and anything else cycles through the ordinary answers.
 * Each picker keeps its own place in that cycle, so two stories never share it.
 */
export function createScenarioPicker(): (prompt: string) => Scenario {
  let next = 0
  return (prompt) => {
    if (/degraded|partial|issues/i.test(prompt)) return degraded
    if (/error/i.test(prompt)) return fatalError
    if (/quote|price/i.test(prompt)) return toolFailure
    if (/tool|search|status|support|market/i.test(prompt)) return toolHeavy
    const matched = onDemand.find((turn) => turn.match!.test(prompt))
    return matched ? fromCanned(matched) : cycle[next++ % cycle.length]
  }
}
