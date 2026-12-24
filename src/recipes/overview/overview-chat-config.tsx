import { useId, useState } from 'react'
import { DataTable, type Column } from '../../components/data-table'
import { SectionCard } from '../../components/section-card'
import { Button } from '../../primitives/button'
import { Checkbox } from '../../primitives/checkbox'
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '../../primitives/field'
import { PencilIcon, PlusIcon } from '../../primitives/icons'
import { Modal } from '../../primitives/modal'
import { Select } from '../../primitives/select'
import { TextInput } from '../../primitives/text-input'
import { Textarea } from '../../primitives/textarea'
import {
  KNOWLEDGE_SOURCES,
  MODELS,
  type ChatConfiguration,
  type ChatSetup,
  type PromptTemplate,
} from './chat-config.fixtures'

type Editor = { kind: 'configuration' | 'template'; id?: string } | null

export function OverviewChatConfig({
  setup,
  onChange,
}: {
  setup: ChatSetup
  onChange: (next: ChatSetup) => void
}) {
  const [editor, setEditor] = useState<Editor>(null)
  const [message, setMessage] = useState('')
  const close = () => setEditor(null)
  const assignedNames = (templateId: string) =>
    setup.configurations
      .filter((config) => config.templateIds.includes(templateId))
      .map((config) => config.name)
  const configColumns: Column<ChatConfiguration>[] = [
    {
      id: 'name',
      header: 'Chat configuration',
      cell: (config) => (
        <span className="block min-w-0">
          <span className="block truncate font-bold text-ink-strong">{config.name}</span>
          <span className="mt-1 block truncate text-xs text-ink-soft">{config.source}</span>
          <span className="mt-1 block text-xs text-ink-soft md:hidden">{config.model}</span>
        </span>
      ),
    },
    {
      id: 'model',
      header: 'Model',
      width: '150px',
      hideBelow: 'md',
      cell: (config) => <span className="text-ink-strong">{config.model}</span>,
    },
    {
      id: 'settings',
      header: 'RAG settings',
      width: '190px',
      hideBelow: 'lg',
      cell: (config) => (
        <span className="block text-xs text-ink-soft">
          Temperature {config.temperature}
          <br />
          Top {config.topK} chunks · {config.maxTokens.toLocaleString('en-US')} output tokens
        </span>
      ),
    },
    {
      id: 'templates',
      header: 'Prompt templates',
      width: '220px',
      hideBelow: 'lg',
      cell: (config) => (
        <span className="block whitespace-normal text-xs text-ink-soft">
          {config.templateIds
            .map((id) => setup.templates.find((template) => template.id === id)?.name)
            .filter(Boolean)
            .join(', ') || 'None assigned'}
        </span>
      ),
    },
  ]
  const templateColumns: Column<PromptTemplate>[] = [
    {
      id: 'name',
      header: 'Prompt template',
      cell: (template) => (
        <span className="block truncate font-bold text-ink-strong">{template.name}</span>
      ),
    },
    {
      id: 'prompt',
      header: 'Instructions',
      hideBelow: 'lg',
      cell: (template) => (
        <span className="block truncate text-xs text-ink-soft" title={template.prompt}>
          {template.prompt}
        </span>
      ),
    },
    {
      id: 'assigned',
      header: 'Chat configurations',
      width: '240px',
      hideBelow: 'md',
      cell: (template) => (
        <span className="block whitespace-normal text-xs text-ink-soft">
          {assignedNames(template.id).join(', ') || 'Not assigned'}
        </span>
      ),
    },
  ]
  const configuration =
    editor?.kind === 'configuration'
      ? setup.configurations.find((config) => config.id === editor.id)
      : undefined
  const template =
    editor?.kind === 'template' ? setup.templates.find((item) => item.id === editor.id) : undefined

  return (
    <>
      <SectionCard
        title="Chat configurations"
        description="Set the model, retrieval, and generation values for each RAG app."
        action={
          <Button
            variant="primary"
            icon={<PlusIcon width={15} height={15} />}
            onClick={() => setEditor({ kind: 'configuration' })}
          >
            Create chat config
          </Button>
        }
        className="bg-panel-solid"
      >
        <DataTable
          caption="RAG chat configurations"
          rows={setup.configurations}
          columns={configColumns}
          rowId={(config) => config.id}
          rowLabel={(config) => config.name}
          minWidth="none"
          minBodyHeight="0px"
          rowActions={[
            {
              id: 'edit',
              label: 'Edit',
              icon: <PencilIcon width={15} height={15} />,
              onSelect: (config) => setEditor({ kind: 'configuration', id: config.id }),
            },
          ]}
          showVisible={1}
          rowActionsVisible="always"
        />
      </SectionCard>
      <SectionCard
        title="Prompt templates"
        description="Create reusable instructions and assign them to one or more chat configurations."
        action={
          <Button
            variant="secondary"
            icon={<PlusIcon width={15} height={15} />}
            onClick={() => setEditor({ kind: 'template' })}
          >
            Create prompt template
          </Button>
        }
        className="bg-panel-solid"
      >
        <DataTable
          caption="Prompt templates"
          rows={setup.templates}
          columns={templateColumns}
          rowId={(item) => item.id}
          rowLabel={(item) => item.name}
          minWidth="none"
          minBodyHeight="0px"
          rowActions={[
            {
              id: 'edit',
              label: 'Edit and assign',
              icon: <PencilIcon width={15} height={15} />,
              onSelect: (item) => setEditor({ kind: 'template', id: item.id }),
            },
          ]}
          showVisible={1}
          rowActionsVisible="always"
        />
      </SectionCard>
      <p role="status" className="text-sm text-ink-soft">
        {message}
      </p>

      <Modal
        open={editor?.kind === 'configuration'}
        onOpenChange={(open) => !open && close()}
        title={configuration ? 'Edit chat configuration' : 'Create chat configuration'}
        description="Choose how this RAG app retrieves context and generates answers."
        size="lg"
      >
        {editor?.kind === 'configuration' && (
          <ConfigurationForm
            key={editor.id ?? 'new'}
            configuration={configuration}
            templates={setup.templates}
            onCancel={close}
            onSave={(saved) => {
              onChange({
                ...setup,
                configurations: configuration
                  ? setup.configurations.map((item) => (item.id === saved.id ? saved : item))
                  : [...setup.configurations, saved],
              })
              setMessage(`Saved ${saved.name}`)
              close()
            }}
          />
        )}
      </Modal>
      <Modal
        open={editor?.kind === 'template'}
        onOpenChange={(open) => !open && close()}
        title={template ? 'Edit prompt template' : 'Create prompt template'}
        description="Write the instructions, then choose the chat configurations that use them."
        size="lg"
      >
        {editor?.kind === 'template' && (
          <TemplateForm
            key={editor.id ?? 'new'}
            template={template}
            configurations={setup.configurations}
            onCancel={close}
            onSave={(saved, assigned) => {
              onChange({
                templates: template
                  ? setup.templates.map((item) => (item.id === saved.id ? saved : item))
                  : [...setup.templates, saved],
                configurations: setup.configurations.map((config) => ({
                  ...config,
                  templateIds: [
                    ...config.templateIds.filter((id) => id !== saved.id),
                    ...(assigned.includes(config.id) ? [saved.id] : []),
                  ],
                })),
              })
              setMessage(
                `Saved ${saved.name} · assigned to ${assigned.length} chat configuration${assigned.length === 1 ? '' : 's'}`,
              )
              close()
            }}
          />
        )}
      </Modal>
    </>
  )
}

function ConfigurationForm({
  configuration,
  templates,
  onCancel,
  onSave,
}: {
  configuration?: ChatConfiguration
  templates: PromptTemplate[]
  onCancel: () => void
  onSave: (saved: ChatConfiguration) => void
}) {
  const id = useId()
  const [draft, setDraft] = useState<ChatConfiguration>(
    () =>
      configuration ?? {
        id: crypto.randomUUID(),
        name: '',
        model: MODELS[0],
        source: KNOWLEDGE_SOURCES[0],
        temperature: 0.2,
        topK: 5,
        maxTokens: 2048,
        templateIds: [],
      },
  )
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (draft.name.trim()) onSave({ ...draft, name: draft.name.trim() })
      }}
    >
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>Configuration name</FieldLabel>
        <TextInput
          id={`${id}-name`}
          required
          value={draft.name}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          placeholder="e.g. Support assistant"
        />
      </Field>
      <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
        <Select
          label="Model"
          value={draft.model}
          options={MODELS.map((model) => ({ value: model, label: model }))}
          onValueChange={(model) => setDraft({ ...draft, model: String(model) })}
        />
        <Select
          label="Knowledge source"
          value={draft.source}
          options={KNOWLEDGE_SOURCES.map((source) => ({ value: source, label: source }))}
          onValueChange={(source) => setDraft({ ...draft, source: String(source) })}
        />
      </div>
      <div className="grid grid-cols-3 gap-4 max-sm:grid-cols-1">
        <Field>
          <FieldLabel htmlFor={`${id}-temperature`}>Temperature</FieldLabel>
          <TextInput
            id={`${id}-temperature`}
            type="number"
            min={0}
            max={2}
            step={0.1}
            required
            value={draft.temperature}
            onChange={(event) => setDraft({ ...draft, temperature: Number(event.target.value) })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-topk`}>Retrieved chunks (top K)</FieldLabel>
          <TextInput
            id={`${id}-topk`}
            type="number"
            min={1}
            step={1}
            required
            value={draft.topK}
            onChange={(event) => setDraft({ ...draft, topK: Number(event.target.value) })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-tokens`}>Max output tokens</FieldLabel>
          <TextInput
            id={`${id}-tokens`}
            type="number"
            min={1}
            step={1}
            required
            value={draft.maxTokens}
            onChange={(event) => setDraft({ ...draft, maxTokens: Number(event.target.value) })}
          />
        </Field>
      </div>
      <FieldSet>
        <FieldLegend>Prompt templates</FieldLegend>
        <FieldDescription>
          Select the reusable instructions this chat configuration uses.
        </FieldDescription>
        {templates.map((template) => (
          <Checkbox
            key={template.id}
            label={template.name}
            checked={draft.templateIds.includes(template.id)}
            onChange={(event) =>
              setDraft({
                ...draft,
                templateIds: event.target.checked
                  ? [...draft.templateIds, template.id]
                  : draft.templateIds.filter((item) => item !== template.id),
              })
            }
          />
        ))}
      </FieldSet>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={!draft.name.trim()}>
          Save chat config
        </Button>
      </div>
    </form>
  )
}

function TemplateForm({
  template,
  configurations,
  onCancel,
  onSave,
}: {
  template?: PromptTemplate
  configurations: ChatConfiguration[]
  onCancel: () => void
  onSave: (saved: PromptTemplate, assigned: string[]) => void
}) {
  const id = useId()
  const [name, setName] = useState(template?.name ?? '')
  const [prompt, setPrompt] = useState(template?.prompt ?? '')
  const [assigned, setAssigned] = useState(() =>
    configurations
      .filter((config) => template && config.templateIds.includes(template.id))
      .map((config) => config.id),
  )
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (name.trim() && prompt.trim())
          onSave(
            { id: template?.id ?? crypto.randomUUID(), name: name.trim(), prompt: prompt.trim() },
            assigned,
          )
      }}
    >
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>Template name</FieldLabel>
        <TextInput
          id={`${id}-name`}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Support answers"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-prompt`}>Prompt instructions</FieldLabel>
        <Textarea
          id={`${id}-prompt`}
          required
          rows={5}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Write the instructions for this template…"
        />
        <FieldDescription>
          Use {'{{context}}'} for retrieved passages and {'{{question}}'} for the user’s question.
        </FieldDescription>
      </Field>
      <FieldSet>
        <FieldLegend>Assign to chat configurations</FieldLegend>
        {configurations.map((config) => (
          <Checkbox
            key={config.id}
            label={config.name}
            checked={assigned.includes(config.id)}
            onChange={(event) =>
              setAssigned((items) =>
                event.target.checked
                  ? [...items, config.id]
                  : items.filter((item) => item !== config.id),
              )
            }
          />
        ))}
      </FieldSet>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={!name.trim() || !prompt.trim()}>
          Save prompt template
        </Button>
      </div>
    </form>
  )
}
