import { WizardFieldErrors } from './field-errors'
import type { WizardNotice } from './types'

/**
 * A larger flow for the stories: a workspace with a name and code name, data
 * connectors configured in JSON, and templates picked from a table, then a
 * Review that reads all of it back. It shows the three ways a step can speak up
 * when something is missing:
 *
 * - an empty page, drawn by the step itself (no connectors yet);
 * - a warning that does not block (a template wants a connector you have not added);
 * - an error that does (nothing chosen, a code name that is not valid), which marks the
 *   fields that are wrong when it can (`WizardFieldErrors`).
 */

export type ConnectorKind = 'rest' | 'webhook' | 'database'

export type Connector = {
  id: string
  name: string
  kind: ConnectorKind
  /** The JSON text exactly as typed, so a half-written edit is never lost. */
  config: string
}

export type WorkspaceDraft = {
  name: string
  code: string
  description: string
  connectors: Connector[]
  templateIds: string[]
}

export const emptyWorkspace: WorkspaceDraft = {
  name: '',
  code: '',
  description: '',
  connectors: [],
  templateIds: [],
}

export const KIND_LABEL: Record<ConnectorKind, string> = {
  rest: 'REST API',
  webhook: 'Webhook',
  database: 'Database',
}

export const KIND_OPTIONS = (Object.keys(KIND_LABEL) as ConnectorKind[]).map((value) => ({
  value,
  label: KIND_LABEL[value],
}))

const STARTER_CONFIG: Record<ConnectorKind, object> = {
  rest: {
    baseUrl: 'https://api.example.com/v1',
    auth: { type: 'bearer', token: '' },
    pollMinutes: 60,
  },
  webhook: { path: '/hooks/incoming', secret: '', events: ['created', 'updated'] },
  database: { host: 'db.example.com', port: 5432, database: 'reporting', password: '' },
}

export const starter = (kind: ConnectorKind) => JSON.stringify(STARTER_CONFIG[kind], null, 2)

export type Template = {
  id: string
  name: string
  description: string
  category: string
  pages: number
  /** The kind of connector the template reads from, if it needs one. */
  needs?: ConnectorKind
}

export const TEMPLATES: Template[] = [
  {
    id: 'support',
    name: 'Support desk',
    description: 'Answers from tickets and help articles.',
    category: 'Customer',
    pages: 6,
    needs: 'rest',
  },
  {
    id: 'knowledge',
    name: 'Knowledge base',
    description: 'One place for policies, how-tos and FAQs.',
    category: 'Company',
    pages: 4,
  },
  {
    id: 'sales',
    name: 'Sales briefing',
    description: 'Account notes and pipeline summaries.',
    category: 'Revenue',
    pages: 5,
    needs: 'database',
  },
  {
    id: 'runbooks',
    name: 'Engineering runbooks',
    description: 'On-call steps and incident history.',
    category: 'Engineering',
    pages: 7,
    needs: 'webhook',
  },
  {
    id: 'finance',
    name: 'Finance close',
    description: 'Checklists and variance notes for the month end.',
    category: 'Finance',
    pages: 3,
  },
]

let counter = 0
export const nextId = () => `connector-${++counter}`

/** The JSON problem in a connector's text, if there is one. */
function configProblem(config: string) {
  try {
    JSON.parse(config)
    return undefined
  } catch {
    return 'is not valid JSON'
  }
}

/** Shows a configuration without the secrets in it, which a Review should never print. */
export function maskedConfig(config: string) {
  try {
    const hide = (value: unknown): unknown =>
      Array.isArray(value)
        ? value.map(hide)
        : value && typeof value === 'object'
          ? Object.fromEntries(
              Object.entries(value).map(([key, inner]) => [
                key,
                /token|secret|password|key/i.test(key) && typeof inner === 'string' && inner
                  ? '••••••'
                  : hide(inner),
              ]),
            )
          : value
    return JSON.stringify(hide(JSON.parse(config)), null, 2)
  } catch {
    return config
  }
}

export const settingsCount = (config: string) => {
  try {
    const parsed: unknown = JSON.parse(config)
    return parsed && typeof parsed === 'object' ? Object.keys(parsed).length : 0
  } catch {
    return 0
  }
}

/** Templates that read from a kind of connector the draft does not have. Informs; never blocks. */
export function templateWarnings(data: WorkspaceDraft): WizardNotice[] {
  const kinds = new Set(data.connectors.map((connector) => connector.kind))
  return TEMPLATES.filter(
    (template) =>
      data.templateIds.includes(template.id) && template.needs && !kinds.has(template.needs),
  ).map((template) => ({
    tone: 'warning',
    title: `${template.name} reads from a ${KIND_LABEL[template.needs!]} connector`,
    body: 'You have not added one, so it will start empty. You can add a connector later.',
  }))
}

/** Says which fields are wrong, so the step can mark each one. */
export function checkBasics({ name, code }: WorkspaceDraft) {
  const fields: Record<string, string> = {}
  if (!name.trim()) fields.name = 'Name the workspace to continue.'
  if (!/^[A-Z][A-Z0-9]{1,7}$/.test(code)) {
    fields.code = 'Give it a code name of 2 to 8 letters or digits, starting with a letter.'
  }
  if (Object.keys(fields).length > 0) throw new WizardFieldErrors(fields)
}

export function checkConnectors({ connectors }: WorkspaceDraft) {
  for (const connector of connectors) {
    if (!connector.name.trim()) {
      throw new Error('Name every connector, or remove the ones you do not need.')
    }
    const problem = configProblem(connector.config)
    if (problem)
      throw new Error(`The configuration for “${connector.name}” ${problem}. Fix it in the editor.`)
  }
}

export function checkTemplates({ templateIds }: WorkspaceDraft) {
  if (templateIds.length === 0) throw new Error('Choose at least one template to continue.')
}

/** Every step's check, for the final submit: a step jumped over is still checked. */
export function checkWorkspace(data: WorkspaceDraft) {
  for (const check of [checkBasics, checkConnectors, checkTemplates]) {
    try {
      check(data)
    } catch (error) {
      // A step jumped over is not in view to mark its fields, so say it in words.
      throw error instanceof WizardFieldErrors
        ? new Error(Object.values(error.fields).join(' '))
        : error
    }
  }
}
export const labelClass = 'flex flex-col gap-1.5 text-ui-small font-semibold text-ink'
