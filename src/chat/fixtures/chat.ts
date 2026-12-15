// Shared fixtures for the chat stories. Plain data in the library's own types,
// so every story reads the same sources, traces and turns. A small,
// self-contained corpus: the library never imports from an app, so none of it
// comes from a demo's mocks.
import type { CannedTurn } from '../engine/chatEngine'
import { sourceHighlights } from '../engine/highlights'
import type {
  AskedOverScope,
  Message,
  Persona,
  PromptTemplate,
  QueuedMessage,
  RecentChat,
  Source,
  Suggestion,
  ToolCall,
  TurnTrace,
} from '../engine/types'
import { heatmapChartSource } from './charts'

// ---------------------------------------------------------------------------
// Sources and highlights
// ---------------------------------------------------------------------------

export const sources: Source[] = [
  {
    id: 1,
    title: 'Support response policy (2026)',
    fileType: 'PDF',
    pageCount: 14,
    updatedLabel: 'Mar 2026',
    url: 'https://library.example.com/policies/support-2026.pdf',
    markdown: `## Response policy

Priority tickets must get a first reply within **4 hours** at all times.

### Targets

| Tier | First reply | Review |
| :--- | ---: | :--- |
| Priority | 4 hours | Daily |
| Standard | 24 hours | Weekly |

Any ticket past its target is escalated to the team lead within one business day.`,
  },
  {
    id: 2,
    title: 'Q2 support report',
    fileType: 'XLSX',
    updatedLabel: 'Jul 2026',
    markdown: `## Support report — Q2

The median first reply on priority tickets closed the quarter at **2h 48m**, 6% quicker than Q1.

Order and access questions account for 71% of ticket volume. The largest single spike is the monthly release on the 15th.`,
  },
  {
    id: 3,
    title: 'Refund approval runbook',
    fileType: 'DOCX',
    pageCount: 6,
    updatedLabel: 'Aug 2026',
    markdown: `## Refund approvals

Refunds over $2,500 need two approvers from different teams. Same-day refunds close at 4:00 PM ET.

1. Initiator submits in the support portal.
2. First approver checks the order details.
3. Second approver confirms against the call log.`,
  },
]

/** Documents read while answering that the answer does not cite. */
export const readSources: Source[] = [
  {
    id: 4,
    title: 'Support response policy (2024)',
    fileType: 'PDF',
    pageCount: 9,
    updatedLabel: 'Jan 2024',
    markdown: `## Response policy

Priority tickets must get a first reply within one business day.`,
    used: false,
  },
  {
    id: 5,
    title: 'Holiday staffing plan',
    fileType: 'DOCX',
    pageCount: 3,
    updatedLabel: 'Nov 2026',
    markdown: `## Holiday cover

Two agents cover the priority queue on public holidays.`,
    used: false,
  },
  {
    id: 6,
    title: 'Escalation contacts',
    fileType: 'XLSX',
    updatedLabel: 'Sep 2026',
    markdown: `## Contacts

Each tier has a team lead and a named backup.`,
    used: false,
  },
]

export const highlights = sourceHighlights(sources, [
  { referenceNumber: 1, phrase: 'within **4 hours** at all times' },
  { referenceNumber: 1, phrase: 'escalated to the team lead within one business day' },
  { referenceNumber: 2, phrase: 'closed the quarter at **2h 48m**' },
  { referenceNumber: 3, phrase: 'Refunds over $2,500 need two approvers from different teams' },
])

export const answerMarkdown = `Your priority queue is **within policy**. The response policy asks for a first reply within 4 hours [1], and the Q2 report puts the median at 2h 48m [2] — about 70% of the time allowed.

Two things to watch:

- The monthly release on the 15th is the largest single spike [2].
- Any refund above $2,500 that follows it needs two approvers [3].

| Measure | Now | Policy |
| :--- | ---: | ---: |
| Priority first reply | 2h 48m | 4h |
| Standard first reply | 19h | 24h |`

// ---------------------------------------------------------------------------
// Tools and traces
// ---------------------------------------------------------------------------

export const tools: Record<'running' | 'done' | 'failed', ToolCall> = {
  running: {
    toolCallId: 't-run',
    name: 'tickets.stats',
    status: 'started',
    input: { queues: ['priority'], asOf: '2026-09-28' },
  },
  done: {
    toolCallId: 't-done',
    name: 'tickets.stats',
    status: 'completed',
    input: { queues: ['priority'], asOf: '2026-09-28' },
    output: { open: 128, medianReplyMinutes: 168, queues: 1 },
  },
  failed: {
    toolCallId: 't-fail',
    name: 'carrier.live_status',
    status: 'failed',
    input: { order: 'SO-10442' },
    error: 'Upstream timed out after 8s',
  },
}

const STARTED = Date.parse('2026-09-28T14:02:11Z')

export const traces: Record<'ok' | 'recovered' | 'stopped' | 'failed', TurnTrace> = {
  ok: {
    status: 'ok',
    startedAt: STARTED,
    ms: 4_210,
    model: 'claude-sonnet-5',
    tokens: 812,
    steps: [
      { id: 'think', label: 'Reasoning', kind: 'thinking', at: 0, ms: 1_140 },
      { id: 't-done', label: 'tickets.stats', kind: 'tool', at: 1_180, ms: 620 },
      { id: 'answer', label: 'Answering', kind: 'content', at: 1_840, ms: 2_370 },
    ],
  },
  recovered: {
    status: 'recovered',
    startedAt: STARTED,
    ms: 6_930,
    model: 'claude-sonnet-5',
    tokens: 764,
    steps: [
      { id: 'think', label: 'Reasoning', kind: 'thinking', at: 0, ms: 980 },
      { id: 't-fail', label: 'carrier.live_status', kind: 'tool', at: 1_000, ms: 8_000 },
      {
        id: 'fault-1',
        label: 'Status service timed out',
        kind: 'fault',
        at: 2_400,
        fault: {
          message: 'Status service timed out; answered from cached data.',
          code: 'status_timeout',
          source: 'tool:live_status',
          detail: { cacheAgeMinutes: 14 },
        },
      },
      { id: 'answer', label: 'Answering', kind: 'content', at: 3_100, ms: 3_830 },
    ],
  },
  stopped: {
    status: 'stopped',
    startedAt: STARTED,
    ms: 2_050,
    steps: [
      { id: 'think', label: 'Reasoning', kind: 'thinking', at: 0, ms: 900 },
      { id: 'answer', label: 'Answering', kind: 'content', at: 940 },
    ],
  },
  failed: {
    status: 'failed',
    startedAt: STARTED,
    ms: 3_400,
    steps: [
      { id: 'think', label: 'Reasoning', kind: 'thinking', at: 0, ms: 1_020 },
      {
        id: 'fault-1',
        label: 'Connection lost',
        kind: 'fault',
        at: 3_380,
        fault: {
          message: 'The connection to the model was lost.',
          code: 'socket_closed',
          source: 'transport',
        },
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

export const scope: AskedOverScope = {
  total: 12_408,
  capturedAt: '2026-09-28T14:02:10Z',
  chips: [
    { kind: 'scope', label: 'Last 90 days' },
    {
      kind: 'facet',
      prefix: 'Teams',
      label: 'Support — Alderfinch',
      ref: { group: 'teams', value: 'sup' },
    },
    {
      kind: 'facet',
      prefix: 'Teams',
      label: 'Logistics',
      ref: { group: 'teams', value: 'log' },
    },
    {
      kind: 'query',
      prefix: 'Order number contains',
      label: '1772',
      count: 4108,
      ref: { group: 'orders', value: '1772' },
    },
    { kind: 'custom', prefix: 'Tag', label: 'q3-offsite' },
  ],
}

const question: Message = {
  id: 1,
  role: 'user',
  content: 'Is the priority queue within the response policy right now?',
}

const answer: Message = {
  id: 2,
  serverId: 'resp_8f42c19b',
  role: 'assistant',
  content: answerMarkdown,
  thinking:
    'The policy sets a first-reply target in hours. I need the current median and the volume, then compare. The Q2 report has both; the runbook matters only if a large refund is needed.',
  thinkingSec: 3,
  streaming: false,
  tools: [tools.done],
  sources,
  highlights,
  followups: [
    'How long to a first reply after the release?',
    'Who can approve a refund today?',
    'Show the standard tier in detail',
  ],
  trace: traces.ok,
}

export const messages = {
  question,
  answer,
  thinking: {
    id: 3,
    role: 'assistant',
    content: '',
    thinking: 'The policy sets a first-reply target in hours. I need the current median and',
    thinkingActive: true,
  } satisfies Message,
  streaming: {
    id: 4,
    role: 'assistant',
    content:
      'Your priority queue is **within policy**. The response policy asks for a first reply within',
    thinking: answer.thinking,
    thinkingSec: 3,
    streaming: true,
    tools: [tools.done],
    sources,
    highlights,
  } satisfies Message,
  recovered: {
    ...answer,
    id: 5,
    tools: [tools.failed],
    trace: traces.recovered,
  } satisfies Message,
  stopped: {
    id: 6,
    role: 'assistant',
    content: 'Your priority queue is **within policy**. The response policy asks',
    streaming: false,
    stopped: true,
    trace: traces.stopped,
  } satisfies Message,
  failed: {
    id: 7,
    role: 'assistant',
    content: '',
    streaming: false,
    trace: traces.failed,
    error: {
      message: 'The connection to the model was lost.',
      code: 'socket_closed',
      source: 'transport',
    },
  } satisfies Message,
  scopedQuestion: { ...question, id: 8, askedOver: scope } satisfies Message,
  /** An answer that quotes its source word for word. */
  quoted: {
    id: 9,
    role: 'assistant',
    content: `The runbook sets the rule for large refunds word for word:

> Refunds over $2,500 need two approvers from different teams [3].

So a refund raised after the release on the 15th needs a second approver lined up before it goes out.`,
    streaming: false,
    sources,
    highlights,
    trace: traces.ok,
  } satisfies Message,
}

// ---------------------------------------------------------------------------
// Composer, queue, panels
// ---------------------------------------------------------------------------

export const personas: Persona[] = [
  { id: 'guide', name: 'Guide', hint: 'Warm, guided answers' },
  { id: 'analyst', name: 'Analyst', hint: 'Numbers first, cited' },
  { id: 'brief', name: 'Brief', hint: 'Short and direct' },
  { id: 'drafter', name: 'Drafter', hint: 'Ideas and drafts' },
]

export const suggestions: Suggestion[] = [
  { text: 'What changed in the support queue since Friday?', reason: 'Monday check-in' },
  { text: 'Which invoices are due this week?', reason: 'Popular in your org' },
  { text: 'Summarize policy updates from the last 7 days', reason: 'New this week' },
  { text: 'Show orders with unusual activity today', reason: 'Trending today' },
  { text: 'Draft a status note for the support team', reason: 'Your routine' },
]

export const typeaheadPool: Suggestion[] = [
  { text: 'Draw the refund approval flow as a diagram', reason: 'New this week' },
  { text: 'Summarize open approvals waiting on me', reason: 'Asked before' },
  { text: 'Show refunds sent yesterday', reason: 'Popular in your org' },
]

export const queue: QueuedMessage[] = [
  { id: 101, text: 'How long to a first reply after the release?' },
  { id: 102, text: 'Who can approve a refund today?' },
  { id: 103, text: 'Draft a note to the team lead summarising both answers' },
]

export const recentChats: RecentChat[] = [
  {
    id: 'current',
    title: 'Monthly support summary',
    snippet: 'Start with today’s open tickets…',
    when: 'Active now',
  },
  {
    id: 'c2',
    title: 'Duplicate invoice on #4471',
    snippet: 'The invoice matched one purchase order twice…',
    when: 'Yesterday',
  },
  {
    id: 'c3',
    title: 'Notice period on the Harbor Street contract',
    snippet: 'The window closes on the 14th unless…',
    when: '3 days ago',
  },
  {
    id: 'c4',
    title: 'Q3 vendor renewals',
    snippet: 'Renewals are tracking 4% under…',
    when: 'Last week',
  },
]

export const promptTemplates: PromptTemplate[] = [
  {
    id: 'session',
    priority: 3,
    label: 'Session context',
    body: 'The reader is signed in and their orders are in scope. Cite the order or ticket whenever one backs a claim.',
  },
  {
    id: 'base',
    priority: 1,
    label: 'Base persona',
    body: 'You are a support assistant. Lead with the number that matters and show the arithmetic behind it.',
  },
  {
    id: 'compliance',
    priority: 2,
    label: 'Compliance',
    body: 'Never promise a date you cannot source. Frame every projection as an estimate and name its assumption.',
  },
]

export const mermaidSource = `flowchart LR
  A[Initiator submits] --> B{Over $2,500?}
  B -- No --> C[One approver]
  B -- Yes --> D[First approver]
  D --> E[Second approver, other team]
  C --> F[Refund sent]
  E --> F`

// ---------------------------------------------------------------------------
// Canned turns for live stories (createCannedResponder cycles through these)
// ---------------------------------------------------------------------------

export const cannedTurns: CannedTurn[] = [
  {
    thinking: answer.thinking!,
    content: answerMarkdown,
    sources,
    highlights,
    followups: answer.followups,
    model: 'claude-sonnet-5',
    tokens: 812,
  },
  {
    match: /chart|graph|heatmap|busiest|plot/i,
    thinking: 'When the load arrives is a grid question: weekday by hour, shaded by volume.',
    content: `Tickets arrive in a weekday-morning wave:\n\n\`\`\`chart\n${heatmapChartSource}\n\`\`\`\n\nTuesday from 10:00 to 12:00 is the busiest block of the week.`,
    followups: ['Which team takes the Tuesday morning peak?'],
  },
  {
    match: /diagram|flow/i,
    thinking: 'A flowchart shows the approval branches more clearly than prose.',
    content: `Here is the refund approval flow [3]:\n\n\`\`\`mermaid\n${mermaidSource}\n\`\`\`\n\nSame-day refunds close at 4:00 PM ET.`,
    sources,
    highlights,
    followups: ['What if the second approver is out?'],
  },
  {
    match: /fail|error/i,
    thinking: 'Checking the live delivery status first.',
    content:
      'The live status service is not answering, so this uses data cached 14 minutes ago: order SO-10442 has left the warehouse.',
    fault: {
      at: 0.4,
      message: 'Status service timed out; answered from cached data.',
      code: 'status_timeout',
      source: 'tool:live_status',
    },
  },
]
