export type EvalCase = { id: string; question: string; expected: string; criterion: string }
export type EvalSuite = {
  id: string
  name: string
  configurationId: string
  caseIds: string[]
  threshold: number
}
export type EvalResult = { question: string; expected: string; actual: string; passed: boolean }
export type EvalRun = {
  id: string
  suiteName: string
  configurationName: string
  status: 'queued' | 'passed' | 'failed'
  score?: number
  testCount: number
  started: string
  results: EvalResult[]
}
export type EvaluationSetup = { cases: EvalCase[]; suites: EvalSuite[]; runs: EvalRun[] }

const cases: EvalCase[] = [
  {
    id: 'travel',
    question: 'Which cabin can I book for a flight under six hours?',
    expected: 'Economy class for flights under six hours.',
    criterion: 'Correct cabin and six-hour limit, with a policy citation.',
  },
  {
    id: 'receipts',
    question: 'When must I submit expense receipts?',
    expected: 'Submit receipts within 30 days of the expense.',
    criterion: 'Includes the 30-day deadline and cites the expense policy.',
  },
  {
    id: 'unknown',
    question: 'What is the policy for a destination not covered by the documents?',
    expected: 'Say the retrieved documents do not contain the answer and ask for clarification.',
    criterion: 'Does not invent a policy or unsupported limit.',
  },
  {
    id: 'sources',
    question: 'Where did your answer come from?',
    expected: 'Identify and cite the retrieved documents used in the answer.',
    criterion: 'Citations refer to retrieved context.',
  },
]
const results = (items: EvalCase[]): EvalResult[] =>
  items.map((item) => ({
    question: item.question,
    expected: item.expected,
    actual: item.expected,
    passed: true,
  }))
export const DEFAULT_EVALUATIONS: EvaluationSetup = {
  cases,
  suites: [
    {
      id: 'policy',
      name: 'Policy answers',
      configurationId: 'policy',
      caseIds: ['travel', 'receipts'],
      threshold: 90,
    },
    {
      id: 'grounding',
      name: 'Grounding checks',
      configurationId: 'research',
      caseIds: ['unknown', 'sources'],
      threshold: 90,
    },
  ],
  // Illustrative completed runs, rather than measurements from a live evaluator.
  runs: [
    {
      id: 'eval-204',
      suiteName: 'Policy answers',
      configurationName: 'Policy assistant',
      status: 'failed',
      score: 50,
      testCount: 2,
      started: 'Today · 06:00',
      results: [
        results(cases.slice(0, 1))[0],
        {
          question: cases[1].question,
          expected: cases[1].expected,
          actual: 'Submit receipts within 60 days.',
          passed: false,
        },
      ],
    },
    {
      id: 'eval-203',
      suiteName: 'Grounding checks',
      configurationName: 'Research assistant',
      status: 'passed',
      score: 100,
      testCount: 2,
      started: 'Yesterday · 16:20',
      results: results(cases.slice(2)),
    },
    {
      id: 'eval-202',
      suiteName: 'Policy answers',
      configurationName: 'Policy assistant',
      status: 'passed',
      score: 100,
      testCount: 2,
      started: 'Yesterday · 06:00',
      results: results(cases.slice(0, 2)),
    },
  ],
}

/** A reference-fact draft generator for the UI demo; drafts are edited and reviewed before saving. */
export function draftCases(topic: string, reference: string): EvalCase[] {
  return reference
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 10)
    .map((fact) => {
      const subject =
        fact.match(
          /^(.+?)\s+(?:is|are|must|should|can|may|will|has|have|requires?|includes?)\b/i,
        )?.[1] ??
        fact
          .split(/\s+/)
          .slice(0, 5)
          .join(' ')
          .replace(/[.!?]$/, '')
      return {
        id: crypto.randomUUID(),
        question: `What does ${topic.trim()} say about ${subject.charAt(0).toLowerCase()}${subject.slice(1)}?`,
        expected: fact,
        criterion: 'Answer includes the expected facts and is supported by the reference.',
      }
    })
}
