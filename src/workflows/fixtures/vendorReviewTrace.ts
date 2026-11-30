// The vendor contract review run for Harbor Street Supply Co., twenty-three
// minutes in: the agents have drafted the review memo and the run is waiting for
// Dana Whitfield, the buyer, to approve it. The same run as `vendorRun`, read as
// a trace: step and stage ids, and the timeline in `APPROVAL_TRACE`, are its own,
// and the typed inputs and outputs agree with `STEP_IO`.
//
// What it exercises that a clean run would not:
//
//  1. Work in parallel: the registry pull, the financials and the owner check all
//     begin together once the intake agent is done.
//  2. A step skipped on purpose: the senior buyer review only runs from
//     $500,000, and this contract is $450,000.
//  3. Minutes of waiting on a person after seconds of machine work, which is what
//     a duration that reads in `19m 32s` rather than tenths is for.
//
// `VENDOR_REVIEW_TRACE_REGISTRY_FAILED` is the same run in which the registry
// pull timed out and the run waited for the buyer, for the stories that show a
// failure the run carried on past.
import type { RunTrace, TraceStep } from '../components/run-trace'

const MODEL = 'claude-sonnet-5-5'

export const VENDOR_REVIEW_TRACE: RunTrace = {
  id: 'harbor-street',
  workflow: 'Vendor contract review',
  title: 'Harbor Street Supply Co. · $450,000',
  state: 'waiting',
  startedBy: 'Dana Whitfield',
  startedLabel: '9:02 AM',
  elapsed: 1380,
  stages: [
    { id: 'intake', name: 'Intake' },
    { id: 'gather', name: 'Gather' },
    { id: 'analyze', name: 'Analyze' },
    { id: 'approve', name: 'Approve' },
    { id: 'decide', name: 'Decide & notify' },
  ],
  steps: [
    {
      id: 'trigger',
      stageId: 'intake',
      kind: 'trigger',
      title: 'Request received',
      status: 'done',
      startedAt: 0,
      duration: 0.4,
      summary: 'A $450,000 request from Harbor Street Supply Co., with 6 documents.',
      description: 'Starts a run when the vendor portal posts a completed request.',
      input: 'portal: vendor portal\nsubmission: request posted',
      output: 'request = 6 documents\nvendor = Harbor Street Supply Co.\namount = $450,000',
    },
    {
      id: 'intake',
      stageId: 'intake',
      kind: 'agent',
      title: 'Intake agent',
      status: 'done',
      startedAt: 4,
      duration: 44,
      summary: '14 fields extracted, and 2 owners to verify.',
      description: 'Classifies the request and extracts the fields the rest of the run needs.',
      input: 'request: 6 documents',
      output: 'fields = 14 fields\nowners = 2 owners',
      reasoning:
        'The six documents are the request form, the draft contract, three years of statements, the articles of organization, an insurance certificate and the owners list. Two owners are listed at 50% each, so both need a check. The scope covers packaging supply and delivery.',
      usage: { model: MODEL, inputTokens: 14800, outputTokens: 2100 },
      calls: [
        { id: 'c1', kind: 'model', label: 'Classify the request', startedAt: 0, duration: 9.4 },
        { id: 'c2', kind: 'tool', label: 'docs.read', startedAt: 9.4, duration: 13.6 },
        { id: 'c3', kind: 'model', label: 'Extract the fields', startedAt: 23, duration: 21 },
      ],
    },
    {
      id: 'registry',
      stageId: 'gather',
      kind: 'tool',
      mono: true,
      title: 'vendor_registry.pull',
      status: 'done',
      startedAt: 48,
      duration: 0.8,
      summary: 'A supplier rating of 742 and no flags.',
      description: 'Pulls the supplier rating and any flags.',
      input: 'fields from Intake agent\nlegal_name: Harbor Street Supply Co.',
      output: 'rating = 742\nflags = None',
    },
    {
      id: 'financials',
      stageId: 'gather',
      kind: 'agent',
      title: 'Review financials',
      status: 'done',
      startedAt: 48,
      duration: 72,
      summary: 'Three years reviewed, with a margin cover of 1.38×.',
      description: 'Reads three years of statements into the standard review template.',
      input: 'request: tax returns and statements, 3 years',
      output: 'financials = 3 years\nmargin_cover = 1.38×',
      reasoning:
        'Three years of statements are enough to see a trend: sales are up steadily and margins hold. The margin cover comes out at 1.38×, above the 1.25× floor the policy asks for. One year’s delivery costs looked high, so I marked them in the summary for the buyer.',
      usage: { model: MODEL, inputTokens: 21500, outputTokens: 4800 },
      calls: [
        { id: 'c1', kind: 'tool', label: 'docs.read', startedAt: 0, duration: 18.5 },
        { id: 'c2', kind: 'model', label: 'Read three years', startedAt: 18.5, duration: 43.6 },
        {
          id: 'c3',
          kind: 'model',
          label: 'Compute cover and trend',
          startedAt: 62.1,
          duration: 9.9,
        },
      ],
    },
    {
      id: 'owners',
      stageId: 'gather',
      kind: 'tool',
      mono: true,
      title: 'owners.verify',
      status: 'done',
      startedAt: 49,
      duration: 2.1,
      summary: 'Both owners verified.',
      description: 'Checks every listed owner against the registry.',
      input: 'owners from Intake agent: 2',
      output: 'verified = 2 of 2 owners',
    },
    {
      id: 'risk',
      stageId: 'analyze',
      kind: 'agent',
      title: 'Risk scoring',
      status: 'done',
      startedAt: 120,
      duration: 38,
      summary: 'Graded 4 of 10 on the risk model.',
      description: 'Scores the vendor against the risk model.',
      input: 'rating: 742\nfinancials: 3 years\nmodel: v3.2',
      output: 'risk_grade = 4 of 10',
      reasoning:
        'A 742 supplier rating and a clean record offset a thin margin in the first of the three years. The model grades the vendor 4 of 10, which is inside the acceptable band for a contract of this size.',
      usage: { model: MODEL, inputTokens: 9200, outputTokens: 1100 },
      calls: [
        { id: 'c1', kind: 'model', label: 'Score against model v3.2', startedAt: 0, duration: 38 },
      ],
    },
    {
      id: 'memo',
      stageId: 'analyze',
      kind: 'agent',
      title: 'Draft review memo',
      status: 'done',
      startedAt: 120,
      duration: 87,
      summary: 'A 7-page memo recommending approval with conditions.',
      description: 'Writes the review memo and a recommendation for the buyer.',
      input: 'financials: 3 years\nmargin_cover: 1.38×\nverified: 2 of 2 owners',
      output: 'review_memo = 7 pages\nrecommendation = Approve with conditions',
      reasoning:
        'The numbers support the contract: a margin cover of 1.38×, a clean registry record and both owners verified. The parent company rates 672 against a policy minimum of 680. A 60-day payment window and a quarterly review cover that, so I recommend approval with conditions, including the quarterly review for the first year.',
      usage: { model: MODEL, inputTokens: 31000, outputTokens: 6400 },
      calls: [
        { id: 'c1', kind: 'model', label: 'Outline the memo', startedAt: 0, duration: 12.4 },
        { id: 'c2', kind: 'tool', label: 'docs.read', startedAt: 12.4, duration: 3.6 },
        { id: 'c3', kind: 'model', label: 'Write the memo', startedAt: 16, duration: 55.2 },
        { id: 'c4', kind: 'tool', label: 'docs.merge', startedAt: 71.2, duration: 2.8 },
        { id: 'c5', kind: 'model', label: 'Write the recommendation', startedAt: 74, duration: 13 },
      ],
    },
    {
      id: 'policy',
      stageId: 'approve',
      kind: 'decision',
      title: 'Policy check',
      status: 'done',
      startedAt: 207,
      duration: 0.6,
      summary: 'One policy exception, so it goes to the buyer.',
      description: 'Routes the run by contract size and any policy exceptions.',
      input: 'amount: $450,000\nrisk_grade: 4 of 10\nreview_memo: 7 pages',
      output: 'route = Buyer approval\nexceptions = 1 exception',
    },
    {
      id: 'approve',
      stageId: 'approve',
      kind: 'human',
      title: 'Approve review memo',
      status: 'waiting',
      startedAt: 207.6,
      duration: 1172.4,
      assignee: 'Dana Whitfield',
      summary: 'Waiting on Dana W., due in 3h 40m.',
      description:
        'The buyer reviews the memo and any policy exception, then approves, asks for changes or declines.',
      input:
        'asked: Dana Whitfield (buyer)\nreview_memo: 7 pages, risk grade 4 of 10\nexception: parent company rating is 672, policy asks for 680\noptions: approve / request changes / decline',
      output: 'No decision yet.',
    },
    {
      id: 'senior',
      stageId: 'approve',
      kind: 'human',
      title: 'Senior buyer review',
      status: 'skipped',
      summary: 'Skipped: $450,000 is under $500,000.',
      description: 'A second approval on larger contracts.',
      input: 'amount: $450,000\nthreshold: $500,000',
      output: 'Not needed for this run.',
    },
    {
      id: 'letter',
      stageId: 'decide',
      kind: 'agent',
      title: 'Draft decision letter',
      status: 'queued',
      summary: 'Starts when the buyer decides.',
      description: 'Prepares the approval letter with the buyer’s conditions.',
      input: 'waiting on Approve review memo',
      output: 'Not started.',
    },
    {
      id: 'notify',
      stageId: 'decide',
      kind: 'tool',
      mono: true,
      title: 'portal.notify',
      status: 'queued',
      summary: 'Starts when the letter is ready.',
      description: 'Sends the decision letter to the vendor through the portal.',
      input: 'waiting on Draft decision letter',
      output: 'Not started.',
    },
  ],
}

const failedRegistry = (step: TraceStep): TraceStep =>
  step.id === 'registry'
    ? {
        ...step,
        status: 'failed',
        duration: 30,
        summary: 'Timed out twice; the run waited for the buyer to go on.',
        output: 'No response from the vendor registry after 2 retries.',
        failure:
          'The vendor registry did not answer after two retries. The run waited for the buyer to continue, and the risk score used the record from the last pull.',
      }
    : step

/** The same run, with the registry pull timed out and the run carried on past it. */
export const VENDOR_REVIEW_TRACE_REGISTRY_FAILED: RunTrace = {
  ...VENDOR_REVIEW_TRACE,
  steps: VENDOR_REVIEW_TRACE.steps.map(failedRegistry),
}
