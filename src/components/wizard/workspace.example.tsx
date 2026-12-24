import { DataTable, StateMessage } from '../data-table'
import { Button } from '../../primitives/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '../../primitives/field'
import { PlugIcon, PlusIcon } from '../../primitives/icons'
import { Textarea } from '../../primitives/textarea'
import { TextInput } from '../../primitives/text-input'
import { ReviewSection, ReviewSections } from './review-section'
import type { WizardNotice, WizardStep } from './types'
import { WizardFields } from './wizard-fields'
import { ConnectorCard } from './workspace.connector.example'
import {
  checkBasics,
  checkConnectors,
  checkTemplates,
  KIND_LABEL,
  labelClass,
  maskedConfig,
  nextId,
  settingsCount,
  starter,
  TEMPLATES,
  templateWarnings,
  type WorkspaceDraft,
} from './workspace.model.example'

export function workspaceSteps(): WizardStep<WorkspaceDraft>[] {
  return [
    {
      id: 'basics',
      title: 'Basics',
      description: 'Name the workspace and say what it is for.',
      summary: ({ name, code }) =>
        name.trim() ? `${name.trim()} · ${code || 'no code yet'}` : undefined,
      validate: checkBasics,
      render: ({ data, setData, errors }) => (
        <WizardFields>
          {/* A failed check names the fields that are wrong; each is marked with the Field parts. */}
          <Field data-invalid={Boolean(errors.name)}>
            <FieldLabel htmlFor="workspace-name">Workspace name</FieldLabel>
            <TextInput
              id="workspace-name"
              value={data.name}
              onChange={(event) => setData({ ...data, name: event.target.value })}
              placeholder="Orion support"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'workspace-name-error' : undefined}
            />
            {errors.name && <FieldError id="workspace-name-error">{errors.name}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(errors.code)}>
            <FieldLabel htmlFor="workspace-code">Code name</FieldLabel>
            <TextInput
              id="workspace-code"
              value={data.code}
              maxLength={8}
              onChange={(event) =>
                setData({
                  ...data,
                  code: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                })
              }
              placeholder="ORION"
              className="font-mono"
              aria-invalid={Boolean(errors.code)}
              aria-describedby={`workspace-code-hint${errors.code ? ' workspace-code-error' : ''}`}
            />
            <FieldDescription id="workspace-code-hint">
              2 to 8 letters or digits. It leads links and ticket numbers, such as ORION-142.
            </FieldDescription>
            {errors.code && <FieldError id="workspace-code-error">{errors.code}</FieldError>}
          </Field>
          <label className={`${labelClass} col-span-full`}>
            Description (optional)
            <Textarea
              rows={4}
              value={data.description}
              onChange={(event) => setData({ ...data, description: event.target.value })}
              placeholder="What the team uses this workspace for."
            />
          </label>
        </WizardFields>
      ),
    },
    {
      id: 'connectors',
      title: 'Data connectors',
      description: 'Choose where the workspace reads from. Each connector is configured in JSON.',
      summary: ({ connectors }) =>
        connectors.length
          ? `${connectors.length} connector${connectors.length === 1 ? '' : 's'}`
          : 'None yet',
      validate: checkConnectors,
      render: ({ data, setData }) => {
        const add = () =>
          setData({
            ...data,
            connectors: [
              ...data.connectors,
              { id: nextId(), name: '', kind: 'rest', config: starter('rest') },
            ],
          })
        return data.connectors.length === 0 ? (
          // The step speaks for itself when there is nothing on it yet.
          <div className="rounded-surface border border-dashed border-line">
            <StateMessage
              icon={<PlugIcon />}
              title="No data connectors yet"
              body="Connect an API, a webhook or a database so the assistant has something to read. You can also skip this and add them later."
              actions={
                <Button variant="primary" icon={<PlusIcon width={16} height={16} />} onClick={add}>
                  Add connector
                </Button>
              }
              minHeight="14rem"
            />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-4">
              {data.connectors.map((connector) => (
                <ConnectorCard
                  key={connector.id}
                  connector={connector}
                  onValueChange={(next) =>
                    setData({
                      ...data,
                      connectors: data.connectors.map((item) =>
                        item.id === next.id ? next : item,
                      ),
                    })
                  }
                  onRemove={() =>
                    setData({
                      ...data,
                      connectors: data.connectors.filter((item) => item.id !== connector.id),
                    })
                  }
                />
              ))}
            </ul>
            <div>
              <Button icon={<PlusIcon width={16} height={16} />} onClick={add}>
                Add another connector
              </Button>
            </div>
          </div>
        )
      },
    },
    {
      id: 'templates',
      title: 'Templates',
      description: 'Pick the templates the workspace starts with. Each one adds a set of pages.',
      summary: ({ templateIds }) =>
        templateIds.length ? `${templateIds.length} selected` : undefined,
      validate: checkTemplates,
      notices: templateWarnings,
      render: ({ data, setData }) => (
        <DataTable
          caption="Workspace templates"
          rows={TEMPLATES}
          rowId={(template) => template.id}
          rowLabel={(template) => template.name}
          sortable={false}
          minWidth="none"
          minBodyHeight="none"
          selectedIds={data.templateIds}
          onSelectionChange={(templateIds) => setData({ ...data, templateIds })}
          columns={[
            {
              id: 'name',
              header: 'Template',
              cell: (template) => (
                <div className="min-w-0">
                  <div className="font-semibold text-ink-strong">{template.name}</div>
                  <div className="text-xs text-ink-soft">{template.description}</div>
                </div>
              ),
            },
            {
              id: 'category',
              header: 'Category',
              width: '8rem',
              hideBelow: 'md',
              cell: (template) => template.category,
            },
            {
              id: 'pages',
              header: 'Pages',
              width: '5rem',
              align: 'end',
              hideBelow: 'xl',
              cell: (template) => template.pages,
            },
          ]}
        />
      ),
    },
    {
      id: 'review',
      title: 'Review',
      description: 'Check everything, then create the workspace.',
      notices: (data) => [
        ...(data.connectors.length === 0
          ? [
              {
                tone: 'warning',
                title: 'No data connectors',
                body: 'The assistant will have nothing to read until you add one.',
              } satisfies WizardNotice,
            ]
          : []),
        ...templateWarnings(data),
      ],
      render: ({ data, goTo }) => {
        const chosen = TEMPLATES.filter((template) => data.templateIds.includes(template.id))
        return (
          <ReviewSections>
            <ReviewSection
              title="Workspace"
              editLabel="Edit workspace"
              onEdit={() => goTo('basics', { returnTo: 'review' })}
              rows={[
                ['Name', data.name.trim() || 'Not entered'],
                ['Code name', data.code || 'Not entered'],
                ['Description', data.description.trim() || 'None'],
              ]}
            />
            <ReviewSection
              title={`Data connectors (${data.connectors.length})`}
              editLabel="Edit data connectors"
              onEdit={() => goTo('connectors', { returnTo: 'review' })}
            >
              {data.connectors.length === 0 ? (
                <p className="text-ui text-ink-soft">None added.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {data.connectors.map((connector) => (
                    <li key={connector.id}>
                      {/* A disclosure keeps the Review short and the configuration one click away. */}
                      <details className="rounded-control border border-line">
                        <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-x-3 px-3 py-2 text-ui">
                          <span className="font-semibold text-ink-strong">
                            {connector.name.trim() || 'Unnamed'}
                          </span>
                          <span className="text-ink-soft">
                            {KIND_LABEL[connector.kind]} · {settingsCount(connector.config)}{' '}
                            settings
                          </span>
                        </summary>
                        <pre className="overflow-x-auto border-t border-line bg-tint/3 px-3 py-2 font-mono text-xs leading-relaxed text-ink">
                          {maskedConfig(connector.config)}
                        </pre>
                      </details>
                    </li>
                  ))}
                </ul>
              )}
            </ReviewSection>
            <ReviewSection
              title={`Templates (${chosen.length})`}
              editLabel="Edit templates"
              onEdit={() => goTo('templates', { returnTo: 'review' })}
            >
              {chosen.length === 0 ? (
                <p className="text-ui text-ink-soft">None chosen.</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {chosen.map((template) => (
                    <li
                      key={template.id}
                      className="flex flex-wrap justify-between gap-x-3 text-ui"
                    >
                      <span className="font-semibold text-ink-strong">{template.name}</span>
                      <span className="text-ink-soft">
                        {template.category} · {template.pages} pages
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </ReviewSection>
          </ReviewSections>
        )
      },
    },
  ]
}
