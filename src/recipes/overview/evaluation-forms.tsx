import { useId, useState } from 'react'
import { Button } from '../../primitives/button'
import { Checkbox } from '../../primitives/checkbox'
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '../../primitives/field'
import { Select } from '../../primitives/select'
import { TextInput } from '../../primitives/text-input'
import { Textarea } from '../../primitives/textarea'
import { plural } from '../../lib/plural'
import type { ChatConfiguration } from './chat-config.fixtures'
import { draftCases, type EvalCase, type EvalSuite } from './evaluation-data'

export function EvalCaseForm({
  testCase,
  suites,
  onSave,
  onCancel,
}: {
  testCase?: EvalCase
  suites: EvalSuite[]
  onSave: (saved: EvalCase, suiteIds: string[]) => void
  onCancel: () => void
}) {
  const id = useId()
  const [question, setQuestion] = useState(testCase?.question ?? '')
  const [expected, setExpected] = useState(testCase?.expected ?? '')
  const [criterion, setCriterion] = useState(
    testCase?.criterion ?? 'Answer contains the expected facts and cites its sources.',
  )
  const [suiteIds, setSuiteIds] = useState(() =>
    suites
      .filter((suite) => testCase && suite.caseIds.includes(testCase.id))
      .map((suite) => suite.id),
  )
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (question.trim() && expected.trim() && criterion.trim())
          onSave(
            {
              id: testCase?.id ?? crypto.randomUUID(),
              question: question.trim(),
              expected: expected.trim(),
              criterion: criterion.trim(),
            },
            suiteIds,
          )
      }}
    >
      <Field>
        <FieldLabel htmlFor={`${id}-question`}>Question</FieldLabel>
        <Textarea
          id={`${id}-question`}
          rows={2}
          required
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-expected`}>Expected answer</FieldLabel>
        <Textarea
          id={`${id}-expected`}
          rows={3}
          required
          value={expected}
          onChange={(event) => setExpected(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-criterion`}>Evaluation criterion</FieldLabel>
        <TextInput
          id={`${id}-criterion`}
          required
          value={criterion}
          onChange={(event) => setCriterion(event.target.value)}
        />
      </Field>
      <FieldSet>
        <FieldLegend>Test suites</FieldLegend>
        {suites.map((suite) => (
          <Checkbox
            key={suite.id}
            label={suite.name}
            checked={suiteIds.includes(suite.id)}
            onChange={(event) =>
              setSuiteIds((ids) =>
                event.target.checked ? [...ids, suite.id] : ids.filter((item) => item !== suite.id),
              )
            }
          />
        ))}
      </FieldSet>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          type="submit"
          variant="primary"
          disabled={!question.trim() || !expected.trim() || !criterion.trim()}
        >
          Save test case
        </Button>
      </div>
    </form>
  )
}

export function EvalSuiteForm({
  suite,
  cases,
  configurations,
  onSave,
  onCancel,
}: {
  suite?: EvalSuite
  cases: EvalCase[]
  configurations: ChatConfiguration[]
  onSave: (saved: EvalSuite) => void
  onCancel: () => void
}) {
  const id = useId()
  const [name, setName] = useState(suite?.name ?? '')
  const [configurationId, setConfigurationId] = useState(
    suite?.configurationId ?? configurations[0]?.id ?? '',
  )
  const [caseIds, setCaseIds] = useState(suite?.caseIds ?? [])
  const [threshold, setThreshold] = useState(suite?.threshold ?? 90)
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (name.trim() && configurationId)
          onSave({
            id: suite?.id ?? crypto.randomUUID(),
            name: name.trim(),
            configurationId,
            caseIds,
            threshold,
          })
      }}
    >
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>Suite name</FieldLabel>
        <TextInput
          id={`${id}-name`}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <Select
        label="Chat configuration"
        value={configurationId}
        onValueChange={(value) => setConfigurationId(String(value))}
        options={configurations.map((config) => ({ value: config.id, label: config.name }))}
      />
      <Field>
        <FieldLabel htmlFor={`${id}-threshold`}>Pass threshold (%)</FieldLabel>
        <TextInput
          id={`${id}-threshold`}
          type="number"
          min={0}
          max={100}
          required
          value={threshold}
          onChange={(event) => setThreshold(Number(event.target.value))}
        />
      </Field>
      <FieldSet>
        <FieldLegend>Test cases</FieldLegend>
        {cases.map((item) => (
          <Checkbox
            key={item.id}
            label={item.question}
            checked={caseIds.includes(item.id)}
            onChange={(event) =>
              setCaseIds((ids) =>
                event.target.checked ? [...ids, item.id] : ids.filter((value) => value !== item.id),
              )
            }
          />
        ))}
      </FieldSet>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={!name.trim() || !configurationId}>
          Save suite
        </Button>
      </div>
    </form>
  )
}

export function GenerateEvalCases({
  suites,
  onAdd,
  onCancel,
}: {
  suites: EvalSuite[]
  onAdd: (cases: EvalCase[], suiteId: string) => void
  onCancel: () => void
}) {
  const id = useId()
  const [topic, setTopic] = useState('')
  const [reference, setReference] = useState('')
  const [suiteId, setSuiteId] = useState('')
  const [drafts, setDrafts] = useState<EvalCase[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const ready = drafts.filter(
    (item) => selected.includes(item.id) && item.question.trim() && item.expected.trim(),
  )
  const changeDraft = (caseId: string, changes: Partial<EvalCase>) =>
    setDrafts((items) => items.map((item) => (item.id === caseId ? { ...item, ...changes } : item)))
  if (drafts.length)
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-ink-soft">
          Review the {plural(drafts.length, 'draft test')}. Edit the questions and expected answers,
          then choose which to add.
        </p>
        {drafts.map((item, index) => (
          <section
            key={item.id}
            aria-label={`Draft test ${index + 1}`}
            className="flex flex-col gap-3 rounded-control border border-line p-3"
          >
            <Checkbox
              label={`Add draft test ${index + 1}`}
              checked={selected.includes(item.id)}
              onChange={(event) =>
                setSelected((ids) =>
                  event.target.checked
                    ? [...ids, item.id]
                    : ids.filter((value) => value !== item.id),
                )
              }
            />
            <Field>
              <FieldLabel htmlFor={`${id}-${item.id}-q`}>Question</FieldLabel>
              <Textarea
                id={`${id}-${item.id}-q`}
                rows={2}
                value={item.question}
                onChange={(event) => changeDraft(item.id, { question: event.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-${item.id}-a`}>Expected answer</FieldLabel>
              <Textarea
                id={`${id}-${item.id}-a`}
                rows={2}
                value={item.expected}
                onChange={(event) => changeDraft(item.id, { expected: event.target.value })}
              />
            </Field>
          </section>
        ))}
        <Select
          label="Add to suite"
          value={suiteId}
          onValueChange={(value) => setSuiteId(String(value))}
          options={[
            { value: '', label: 'No suite yet' },
            ...suites.map((suite) => ({ value: suite.id, label: suite.name })),
          ]}
        />
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button
            onClick={() => {
              setDrafts([])
              setSelected([])
            }}
          >
            Back
          </Button>
          <Button onClick={onCancel}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!ready.length}
            onClick={() =>
              onAdd(
                ready.map((item) => ({
                  ...item,
                  question: item.question.trim(),
                  expected: item.expected.trim(),
                })),
                suiteId,
              )
            }
          >
            Add reviewed tests ({ready.length})
          </Button>
        </div>
      </div>
    )
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (topic.trim() && reference.trim()) {
          const generated = draftCases(topic, reference)
          setDrafts(generated)
          setSelected(generated.map((item) => item.id))
        }
      }}
    >
      <Field>
        <FieldLabel htmlFor={`${id}-topic`}>Topic or document</FieldLabel>
        <TextInput
          id={`${id}-topic`}
          required
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          placeholder="e.g. Expense policy"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-reference`}>Reference facts</FieldLabel>
        <Textarea
          id={`${id}-reference`}
          required
          rows={6}
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          placeholder="Receipts must be submitted within 30 days.&#10;Flights under six hours are economy class."
        />
        <FieldDescription>
          One reference fact per line, up to ten. The demo prepares editable draft questions and
          uses each fact as the expected answer.
        </FieldDescription>
      </Field>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={!topic.trim() || !reference.trim()}>
          Generate draft tests
        </Button>
      </div>
    </form>
  )
}
