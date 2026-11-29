// The run this demo draws: a vendor contract review that stops on a human
// approval.
//
// This is the whole of the example. Everything else in ../components is generic, so
// swapping this file out is what it takes to draw a different workflow.
import {
  feeds,
  GATE_W,
  never,
  type EdgeSeed,
  type StageSeed,
  type StatusMap,
  type StepSeed,
} from '../components/index'
import type {
  RunDetail,
  RunInputSpec,
  RunOutputSpec,
  StepIO,
  StepOutput,
} from '../engine/wireProtocol'
import { io, PEOPLE } from './io-spec'

/**
 * What this example puts in the detail panel. The canvas only carries it.
 *
 * It is now the shape every run uses, wire included, so it lives with the
 * protocol — this alias is kept because "VendorDetail" is what reads right in a
 * file about a vendor.
 */
export type VendorDetail = RunDetail

export const STAGES: StageSeed[] = [
  { id: 'intake', name: 'Intake', sub: '2 steps · 0:48', status: 'done' },
  { id: 'gather', name: 'Gather', sub: '3 steps · 1:12', status: 'done' },
  { id: 'analyze', name: 'Analyze', sub: '2 steps · 2:05', status: 'done' },
  { id: 'approve', name: 'Approve', sub: 'Waiting on Dana W.', status: 'current' },
  { id: 'decide', name: 'Decide & notify', sub: '2 steps', status: 'upcoming' },
]

/** Lane geometry behind the normal view, in flow coordinates. */
export const STAGE_LANES: Record<string, { x: number; w: number }> = {
  intake: { x: -80, w: 330 },
  gather: { x: 250, w: 300 },
  analyze: { x: 550, w: 300 },
  approve: { x: 850, w: 570 },
  decide: { x: 1420, w: 330 },
}

export const INITIAL_STATUS: StatusMap = {
  trigger: 'done',
  intake: 'done',
  registry: 'done',
  financials: 'done',
  owners: 'done',
  risk: 'done',
  memo: 'done',
  policy: 'done',
  approve: 'waiting',
  senior: 'skipped',
  letter: 'queued',
  notify: 'queued',
}

const APPROVAL_TRACE: [string, string, string][] = [
  ['0:00', 'Request received', ''],
  ['0:04', 'Intake agent', '44s'],
  ['0:48', 'vendor_registry.pull', '0.8s'],
  ['0:48', 'Review financials', '1:12'],
  ['0:49', 'owners.verify', '2.1s'],
  ['2:00', 'Risk scoring', '38s'],
  ['2:00', 'Draft review memo', '1:27'],
  ['3:27', 'Policy check · 1 exception', ''],
]

export const STEPS: StepSeed<VendorDetail>[] = [
  {
    id: 'trigger',
    kind: 'trigger',
    stageId: 'intake',
    title: 'Request received',
    meta: 'Vendor portal · 9:02 AM',
    x: 0,
    y: 64,
    detail: {
      summary: 'The run starts when the vendor portal posts a completed request.',
      rows: [
        ['Source', 'Vendor portal'],
        ['Received', '9:02 AM'],
        ['Documents', '6 files'],
      ],
    },
  },
  {
    id: 'intake',
    kind: 'agent',
    stageId: 'intake',
    title: 'Intake agent',
    meta: '14 fields from 6 docs',
    x: 0,
    y: 200,
    detail: {
      summary: 'Classifies the request and extracts fields from uploaded documents.',
      rows: [
        ['Extracted', '14 fields'],
        ['Documents', '6 of 6 read'],
        ['Took', '44s'],
      ],
    },
  },
  {
    id: 'registry',
    kind: 'tool',
    stageId: 'gather',
    title: 'vendor_registry.pull',
    mono: true,
    meta: 'Rating 742 · no flags',
    x: 300,
    y: 20,
    detail: {
      summary: 'Pulls the supplier rating and any flags from the vendor registry.',
      rows: [
        ['Supplier rating', '742'],
        ['Flags', 'None'],
        ['Took', '0.8s'],
      ],
    },
  },
  {
    id: 'financials',
    kind: 'agent',
    stageId: 'gather',
    title: 'Review financials',
    meta: '3 years · margin cover 1.38×',
    x: 300,
    y: 200,
    detail: {
      summary: 'Reads three years of statements into the standard review template.',
      rows: [
        ['Margin cover', '1.38×'],
        ['Sales, 2025', '−18%'],
        ['Took', '1:12'],
      ],
    },
  },
  {
    id: 'owners',
    kind: 'tool',
    stageId: 'gather',
    title: 'owners.verify',
    mono: true,
    meta: '2 of 2 owners verified',
    x: 300,
    y: 380,
    detail: {
      summary: 'Checks every listed owner against the registry.',
      rows: [
        ['Owners', '2 of 2 verified'],
        ['Took', '2.1s'],
      ],
    },
  },
  {
    id: 'risk',
    kind: 'agent',
    stageId: 'analyze',
    title: 'Risk scoring',
    meta: 'Grade 4 of 10 · model v3.2',
    x: 600,
    y: 110,
    detail: {
      summary: 'Scores the vendor against the risk model.',
      rows: [
        ['Risk grade', '4 of 10'],
        ['Model', 'v3.2'],
        ['Took', '38s'],
      ],
    },
  },
  {
    id: 'memo',
    kind: 'agent',
    stageId: 'analyze',
    title: 'Draft review memo',
    meta: 'Approve with conditions',
    x: 600,
    y: 290,
    detail: {
      summary: 'Writes the review memo and a recommendation for the buyer.',
      rows: [
        ['Recommends', 'Approve with conditions'],
        ['Memo', '7 pages'],
        ['Took', '1:27'],
      ],
    },
  },
  {
    id: 'policy',
    kind: 'decision',
    stageId: 'approve',
    title: 'Policy check',
    meta: '1 exception',
    x: 900,
    y: 200,
    w: GATE_W,
    detail: {
      summary: 'Routes the run by contract size and policy exceptions.',
      rows: [
        ['Exceptions', '1'],
        ['Routed to', 'Buyer approval'],
        ['Senior buyer', 'Not required under $500,000'],
      ],
    },
  },
  {
    id: 'approve',
    kind: 'human',
    stageId: 'approve',
    initials: 'DW',
    title: 'Approve review memo',
    meta: 'Due in 3h 40m',
    // The countdown and the name are this run's, not the canvas's.
    statusLabel: '3h 40m',
    assignee: 'Dana Whitfield',
    x: 1174,
    y: 183,
    detail: {
      summary:
        'Review the drafted memo and the policy exception. Nothing after this step runs until you decide.',
      due: 'Today 2:00 PM · 3h 40m left',
      rows: [
        ['Routed by', 'Policy check'],
        ['If approved', 'Draft decision letter'],
      ],
      recommendation: {
        from: 'Draft review memo',
        verdict: 'Approve with conditions',
        figures: [
          ['Contract', '$450,000'],
          ['Risk grade', '4 of 10'],
          ['Margin cover', '1.38×'],
        ],
      },
      exception: {
        text: 'Parent company rating is 672. Policy asks for 680.',
        mitigant: 'Mitigant in memo: a 60-day payment window and a quarterly review.',
      },
      trace: APPROVAL_TRACE,
    },
  },
  {
    id: 'senior',
    kind: 'human',
    stageId: 'approve',
    title: 'Senior buyer review',
    meta: 'Only if contract ≥ $500,000',
    x: 1174,
    y: 380,
    detail: {
      summary: 'A second approval that only runs on larger contracts.',
      rows: [
        ['Role', 'Senior buyer'],
        ['Threshold', '$500,000'],
        ['This run', 'Skipped — $450,000'],
      ],
    },
  },
  {
    id: 'letter',
    kind: 'agent',
    stageId: 'decide',
    title: 'Draft decision letter',
    meta: 'Starts after your approval',
    x: 1474,
    y: 200,
    detail: {
      summary: 'Prepares the approval letter with the buyer’s conditions.',
      rows: [
        ['Starts after', 'Your approval'],
        ['Typical time', '~40s'],
      ],
    },
  },
  {
    id: 'notify',
    kind: 'tool',
    stageId: 'decide',
    title: 'portal.notify',
    mono: true,
    meta: 'Emails the vendor',
    x: 1474,
    y: 380,
    detail: {
      summary: 'Sends the decision letter to the vendor through the portal.',
      rows: [['Sends', 'Decision letter to vendor']],
    },
  },
]

export const STEP_BY_ID = new Map(STEPS.map((s) => [s.id, s]))

export const EDGE_SEEDS: EdgeSeed[] = [
  { from: 'trigger', to: 'intake', state: feeds('intake') },
  { from: 'intake', to: 'registry', state: feeds('registry') },
  { from: 'intake', to: 'financials', state: feeds('financials') },
  { from: 'intake', to: 'owners', state: feeds('owners') },
  { from: 'registry', to: 'risk', state: feeds('risk') },
  { from: 'financials', to: 'risk', state: feeds('risk') },
  { from: 'financials', to: 'memo', state: feeds('memo') },
  { from: 'owners', to: 'memo', state: feeds('memo') },
  { from: 'risk', to: 'policy', state: feeds('policy') },
  { from: 'memo', to: 'policy', state: feeds('policy') },
  { from: 'policy', to: 'approve', state: feeds('approve') },
  { from: 'policy', to: 'senior', state: never },
  { from: 'letter', to: 'notify', state: feeds('notify') },
  { from: 'senior', to: 'letter', state: never },
  { from: 'approve', to: 'letter', state: feeds('letter') },
]

/** What the run was started with. */
export const RUN_INPUT_SPECS: RunInputSpec[] = [
  {
    name: 'request',
    type: 'file',
    required: true,
    description: 'The completed request and its documents.',
  },
  { name: 'vendor', type: 'text', required: true, description: 'The company being reviewed.' },
  { name: 'amount', type: 'money', required: true, description: 'The contract value.' },
  {
    name: 'term_months',
    type: 'number',
    required: true,
    description: 'The length of the contract, in months.',
  },
  {
    name: 'references',
    type: 'list',
    required: false,
    description: 'Anyone vouching for the vendor, one per line.',
  },
  {
    name: 'reviewer',
    type: 'person',
    required: true,
    description: 'Who approves the review memo.',
    options: PEOPLE,
  },
]

export const RUN_OUTPUT_SPECS: RunOutputSpec[] = [
  {
    name: 'review_memo',
    type: 'file',
    description: 'The memo and its recommendation.',
    goesTo: 'Vendor file',
  },
  {
    name: 'risk_grade',
    type: 'number',
    description: 'The grade from the risk model, 1 to 10.',
    goesTo: 'Vendor file',
  },
  {
    name: 'decision',
    type: 'choice',
    description: 'Approved, sent back or declined.',
    goesTo: 'Vendor portal',
  },
  {
    name: 'decision_letter',
    type: 'file',
    description: 'The letter sent to the vendor.',
    goesTo: 'Vendor',
  },
]

export const RUN_INPUTS: Record<string, string> = {
  request: 'Harbor_Street_request.pdf',
  vendor: 'Harbor Street Supply Co.',
  amount: '$450,000',
  term_months: '36',
  references: 'Northwind Supply\nOakmont Freight',
  reviewer: 'Dana Whitfield',
}

/**
 * Each step's inputs and outputs. Outputs carry values only where this run has
 * produced them: everything up to the policy check.
 */
export const STEP_IO: Record<string, StepIO> = {
  trigger: io(
    'request:file<run; vendor:text<run; amount:money<run',
    'request:file=6 documents; vendor:text=Harbor Street Supply Co.; amount:money=$450,000',
  ),
  intake: io('request:file<trigger', 'fields:object=14 fields; owners:list=2 owners'),
  registry: io('fields:object<intake', 'rating:number=742; flags:list=None'),
  financials: io('request:file<trigger', 'financials:object=3 years; margin_cover:number=1.38×'),
  owners: io('owners:list<intake', 'verified:boolean=2 of 2 owners'),
  risk: io('rating:number<registry; financials:object<financials', 'risk_grade:number=4 of 10'),
  memo: io(
    'financials:object<financials; margin_cover:number<financials; verified:boolean<owners',
    'review_memo:file=7 pages; recommendation:choice=Approve with conditions',
  ),
  policy: io(
    'amount:money<trigger; risk_grade:number<risk; review_memo:file<memo',
    'route:choice=Buyer approval; exceptions:list=1 exception',
  ),
  approve: io(
    'review_memo:file<memo; risk_grade:number<risk; exceptions:list<policy',
    'decision:choice; conditions:text',
  ),
  senior: io('review_memo:file<memo; exceptions:list<policy', 'decision:choice'),
  letter: io('decision:choice<approve; conditions:text<approve', 'decision_letter:file'),
  notify: io('decision_letter:file<letter', 'delivery_receipt:object'),
}

/** What the approval produces once it is given. */
export const APPROVAL_OUTPUTS: StepOutput[] = [
  { name: 'decision', type: 'choice', value: 'Approved' },
  { name: 'conditions', type: 'text', value: 'Quarterly review for the first year' },
]

/** What the buyer's decision does to the rest of the run. */
export function applyDecision(statuses: StatusMap, decision: 'approved' | 'changes'): StatusMap {
  if (decision === 'changes') {
    return { ...statuses, approve: 'changes', memo: 'running' }
  }
  return { ...statuses, approve: 'approved', letter: 'running', notify: 'queued' }
}
