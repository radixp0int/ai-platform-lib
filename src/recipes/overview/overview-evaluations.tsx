import { useState } from 'react'
import { DataTable, type Column } from '../../components/data-table'
import { SectionCard } from '../../components/section-card'
import { Button } from '../../primitives/button'
import { ListIcon, PencilIcon, PlusIcon } from '../../primitives/icons'
import { Modal } from '../../primitives/modal'
import { Pill } from '../../primitives/pill'
import { SearchField } from '../../primitives/search-field'
import { Select } from '../../primitives/select'
import { plural } from '../../lib/plural'
import type { ChatConfiguration } from './chat-config.fixtures'
import { EvalCaseForm, EvalSuiteForm, GenerateEvalCases } from './evaluation-forms'
import type { EvaluationSetup, EvalCase, EvalSuite } from './evaluation-data'

type Editor = { kind: 'case' | 'suite' | 'generate' | 'run'; id?: string } | null

export function OverviewEvaluations({
  setup,
  configurations,
  onChange,
}: {
  setup: EvaluationSetup
  configurations: ChatConfiguration[]
  onChange: (next: EvaluationSetup) => void
}) {
  const [editor, setEditor] = useState<Editor>(null)
  const [query, setQuery] = useState('')
  const [resultId, setResultId] = useState<string | null>(null)
  const [suiteId, setSuiteId] = useState(setup.suites[0]?.id ?? '')
  const [message, setMessage] = useState('')
  const close = () => setEditor(null)
  const currentCase =
    editor?.kind === 'case' ? setup.cases.find((item) => item.id === editor.id) : undefined
  const currentSuite =
    editor?.kind === 'suite' ? setup.suites.find((item) => item.id === editor.id) : undefined
  const chosenSuite = setup.suites.find((suite) => suite.id === suiteId)
  const results = setup.runs.find((run) => run.id === resultId)
  const needle = query.trim().toLocaleLowerCase()
  const caseColumns: Column<EvalCase>[] = [
    {
      id: 'question',
      header: 'Question',
      cell: (item) => (
        <span
          title={item.question}
          className="block whitespace-normal text-ui-sm font-semibold text-ink-strong"
        >
          {item.question}
        </span>
      ),
    },
    {
      id: 'expected',
      header: 'Expected answer',
      cell: (item) => (
        <span title={item.expected} className="block whitespace-normal text-xs text-ink-soft">
          {item.expected}
        </span>
      ),
    },
    {
      id: 'criterion',
      header: 'Evaluation criterion',
      hideBelow: 'lg',
      cell: (item) => (
        <span className="block whitespace-normal text-xs text-ink-soft">{item.criterion}</span>
      ),
    },
  ]
  const suiteColumns: Column<EvalSuite>[] = [
    {
      id: 'name',
      header: 'Test suite',
      cell: (suite) => (
        <span className="block truncate font-bold text-ink-strong">{suite.name}</span>
      ),
    },
    {
      id: 'configuration',
      header: 'Chat configuration',
      hideBelow: 'md',
      cell: (suite) => (
        <span className="block truncate text-xs text-ink-soft">
          {configurations.find((config) => config.id === suite.configurationId)?.name ??
            'Choose a configuration'}
        </span>
      ),
    },
    {
      id: 'cases',
      header: 'Tests',
      width: '80px',
      cell: (suite) => <span>{suite.caseIds.length}</span>,
    },
    {
      id: 'threshold',
      header: 'Pass threshold',
      width: '150px',
      hideBelow: 'lg',
      cell: (suite) => <span className="text-ink-soft">{suite.threshold}%</span>,
    },
  ]
  const runColumns: Column<EvaluationSetup['runs'][number]>[] = [
    {
      id: 'suite',
      header: 'Evaluation run',
      cell: (run) => (
        <span className="block">
          <span className="block truncate font-semibold text-ink-strong">{run.suiteName}</span>
          <span className="mt-1 block text-xs text-ink-soft">
            {run.id} · {plural(run.testCount, 'test')}
          </span>
        </span>
      ),
    },
    {
      id: 'configuration',
      header: 'Chat configuration',
      hideBelow: 'md',
      cell: (run) => (
        <span className="block truncate text-xs text-ink-soft">{run.configurationName}</span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      width: '100px',
      cell: (run) => (
        <Pill
          size="sm"
          tone={
            run.status === 'passed' ? 'success' : run.status === 'failed' ? 'danger' : 'neutral'
          }
        >
          {run.status === 'passed' ? 'Passed' : run.status === 'failed' ? 'Failed' : 'Queued'}
        </Pill>
      ),
    },
    {
      id: 'score',
      header: 'Score',
      width: '90px',
      hideBelow: 'sm',
      cell: (run) => (run.score === undefined ? '—' : `${run.score}%`),
    },
    {
      id: 'started',
      header: 'Started',
      width: '150px',
      hideBelow: 'lg',
      cell: (run) => <span className="text-xs text-ink-soft">{run.started}</span>,
    },
  ]
  return (
    <>
      <SectionCard
        title="Test cases"
        description="Define the question, the expected answer, and how the response should be checked."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setEditor({ kind: 'generate' })}>
              Generate tests
            </Button>
            <Button
              variant="primary"
              icon={<PlusIcon width={15} height={15} />}
              onClick={() => setEditor({ kind: 'case' })}
            >
              Create test case
            </Button>
          </div>
        }
        className="bg-panel-solid"
      >
        <div className="p-3">
          <SearchField
            type="search"
            label="Search test cases"
            placeholder="Search questions or expected answers…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <DataTable
          caption="Evaluation test cases"
          rows={setup.cases.filter((item) =>
            `${item.question} ${item.expected}`.toLocaleLowerCase().includes(needle),
          )}
          columns={caseColumns}
          rowId={(item) => item.id}
          rowLabel={(item) => item.question}
          minWidth="none"
          minBodyHeight="0px"
          rowActionsVisible="always"
          rowActions={[
            {
              id: 'edit',
              label: 'Edit',
              icon: <PencilIcon width={15} height={15} />,
              onSelect: (item) => setEditor({ kind: 'case', id: item.id }),
            },
          ]}
          showVisible={1}
        />
      </SectionCard>
      <SectionCard
        title="Test suites"
        description="Group test cases and select the chat configuration they evaluate."
        action={
          <Button
            variant="secondary"
            icon={<PlusIcon width={15} height={15} />}
            onClick={() => setEditor({ kind: 'suite' })}
          >
            Create test suite
          </Button>
        }
        className="bg-panel-solid"
      >
        <DataTable
          caption="Evaluation test suites"
          rows={setup.suites}
          columns={suiteColumns}
          rowId={(suite) => suite.id}
          rowLabel={(suite) => suite.name}
          minWidth="none"
          minBodyHeight="0px"
          rowActionsVisible="always"
          rowActions={[
            {
              id: 'edit',
              label: 'Edit',
              icon: <PencilIcon width={15} height={15} />,
              onSelect: (suite) => setEditor({ kind: 'suite', id: suite.id }),
            },
          ]}
          showVisible={1}
        />
      </SectionCard>
      <SectionCard
        title="Evaluation runs"
        description="Inspect expected versus actual answers and follow queued evaluations."
        action={
          <Button variant="secondary" onClick={() => setEditor({ kind: 'run' })}>
            Queue evaluation
          </Button>
        }
        className="bg-panel-solid"
      >
        <DataTable
          caption="Evaluation runs"
          rows={setup.runs}
          columns={runColumns}
          rowId={(run) => run.id}
          rowLabel={(run) => run.id}
          minWidth="none"
          minBodyHeight="0px"
          rowActionsVisible="always"
          rowActions={[
            {
              id: 'results',
              label: 'View results',
              icon: <ListIcon width={15} height={15} />,
              onSelect: (run) => setResultId(run.id),
            },
          ]}
          showVisible={1}
        />
      </SectionCard>
      <p role="status" className="text-sm text-ink-soft">
        {message}
      </p>
      <Modal
        open={editor?.kind === 'case'}
        onOpenChange={(open) => !open && close()}
        title={currentCase ? 'Edit test case' : 'Create test case'}
        size="lg"
      >
        {editor?.kind === 'case' && (
          <EvalCaseForm
            key={editor.id ?? 'new'}
            testCase={currentCase}
            suites={setup.suites}
            onCancel={close}
            onSave={(saved, suites) => {
              onChange({
                ...setup,
                cases: currentCase
                  ? setup.cases.map((item) => (item.id === saved.id ? saved : item))
                  : [...setup.cases, saved],
                suites: setup.suites.map((suite) => ({
                  ...suite,
                  caseIds: [
                    ...suite.caseIds.filter((id) => id !== saved.id),
                    ...(suites.includes(suite.id) ? [saved.id] : []),
                  ],
                })),
              })
              setMessage('Saved test case')
              close()
            }}
          />
        )}
      </Modal>
      <Modal
        open={editor?.kind === 'suite'}
        onOpenChange={(open) => !open && close()}
        title={currentSuite ? 'Edit test suite' : 'Create test suite'}
        size="lg"
      >
        {editor?.kind === 'suite' && (
          <EvalSuiteForm
            key={editor.id ?? 'new'}
            suite={currentSuite}
            cases={setup.cases}
            configurations={configurations}
            onCancel={close}
            onSave={(saved) => {
              onChange({
                ...setup,
                suites: currentSuite
                  ? setup.suites.map((suite) => (suite.id === saved.id ? saved : suite))
                  : [...setup.suites, saved],
              })
              setMessage(`Saved ${saved.name}`)
              close()
            }}
          />
        )}
      </Modal>
      <Modal
        open={editor?.kind === 'generate'}
        onOpenChange={(open) => !open && close()}
        title="Generate test cases"
        description="Prepare reference-based draft questions and expected answers, then review them before adding."
        size="lg"
      >
        {editor?.kind === 'generate' && (
          <GenerateEvalCases
            suites={setup.suites}
            onCancel={close}
            onAdd={(cases, target) => {
              onChange({
                ...setup,
                cases: [...setup.cases, ...cases],
                suites: setup.suites.map((suite) =>
                  suite.id === target
                    ? { ...suite, caseIds: [...suite.caseIds, ...cases.map((item) => item.id)] }
                    : suite,
                ),
              })
              setMessage(`Added ${plural(cases.length, 'reviewed test case')}`)
              close()
            }}
          />
        )}
      </Modal>
      <Modal
        open={editor?.kind === 'run'}
        onOpenChange={(open) => !open && close()}
        title="Queue evaluation"
        description="Demo preview: new runs stay queued until an evaluation service is connected."
        size="md"
      >
        <div className="flex flex-col gap-4">
          <Select
            label="Test suite"
            value={suiteId}
            onValueChange={(value) => setSuiteId(String(value))}
            options={setup.suites.map((suite) => ({
              value: suite.id,
              label: `${suite.name} · ${plural(suite.caseIds.length, 'test')}`,
              disabled: !suite.caseIds.length,
            }))}
          />
          <p className="text-sm text-ink-soft">
            Chat configuration:{' '}
            {configurations.find((config) => config.id === chosenSuite?.configurationId)?.name ??
              'None selected'}
          </p>
          <div className="flex justify-end gap-2">
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              disabled={
                !chosenSuite?.caseIds.length ||
                !configurations.some((config) => config.id === chosenSuite.configurationId)
              }
              onClick={() => {
                if (!chosenSuite?.caseIds.length) return
                const configuration = configurations.find(
                  (config) => config.id === chosenSuite.configurationId,
                )
                if (!configuration) return
                onChange({
                  ...setup,
                  runs: [
                    {
                      id: `eval-${crypto.randomUUID().slice(0, 8)}`,
                      suiteName: chosenSuite.name,
                      configurationName: configuration.name,
                      status: 'queued',
                      testCount: chosenSuite.caseIds.length,
                      started: 'Just now',
                      results: [],
                    },
                    ...setup.runs,
                  ],
                })
                setMessage(
                  `Queued ${chosenSuite.name} · ${plural(chosenSuite.caseIds.length, 'test')}`,
                )
                close()
              }}
            >
              Queue run
            </Button>
          </div>
        </div>
      </Modal>
      <Modal
        open={!!results}
        onOpenChange={(open) => !open && setResultId(null)}
        title={results ? `Results · ${results.suiteName}` : 'Evaluation results'}
        description={results ? `${results.configurationName} · ${results.id}` : undefined}
        size="lg"
      >
        {results && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-ink-soft">
              {results.status === 'queued'
                ? 'Queued. Results are pending; no score has been recorded.'
                : `${results.score}% · ${results.results.filter((item) => item.passed).length} of ${results.testCount} tests passed`}
            </p>
            <ul className="flex flex-col gap-4">
              {results.results.map((item, index) => (
                <li
                  key={index}
                  className="flex flex-col gap-2 rounded-control border border-line p-3"
                >
                  <Pill tone={item.passed ? 'success' : 'danger'} className="self-start">
                    {item.passed ? 'Passed' : 'Failed'}
                  </Pill>
                  <h3 className="text-sm font-bold text-ink-strong">{item.question}</h3>
                  <dl className="flex flex-col gap-2 text-sm">
                    <div>
                      <dt className="font-semibold text-ink-strong">Expected answer</dt>
                      <dd className="mt-1 text-ink-soft">{item.expected}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-strong">Actual answer</dt>
                      <dd className="mt-1 text-ink-soft">{item.actual}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </>
  )
}
