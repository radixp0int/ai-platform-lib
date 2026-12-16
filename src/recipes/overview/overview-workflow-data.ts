import type { WorkflowRow } from '../workflows/fixtures/workflows'
import { VENDOR_CONTRACT_SPEC } from '../workflows/fixtures/vendor-contract-review'

export type WorkflowDefinition = {
  id: string
  name: string
  description: string
  startsWhen: string
  stages: string[]
  draft: boolean
}

const storageKey = (tenantId: string) => `ai-platform:workflow-drafts:${tenantId}`

export function readWorkflowDrafts(tenantId: string): WorkflowDefinition[] | undefined {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(storageKey(tenantId)) ?? 'null')
    if (
      Array.isArray(saved) &&
      saved.every(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.description === 'string' &&
          typeof item.startsWhen === 'string' &&
          typeof item.draft === 'boolean' &&
          Array.isArray(item.stages) &&
          item.stages.every((stage: unknown) => typeof stage === 'string'),
      )
    )
      return saved as WorkflowDefinition[]
  } catch {
    // Use the authored workflows when session storage is unavailable or invalid.
  }
}

export function saveWorkflowDrafts(tenantId: string, definitions: WorkflowDefinition[]) {
  try {
    sessionStorage.setItem(storageKey(tenantId), JSON.stringify(definitions))
  } catch {
    // The Overview state still retains edits while this page is open.
  }
}

export function definitionsFor(rows: WorkflowRow[]): WorkflowDefinition[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description:
      row.id === VENDOR_CONTRACT_SPEC.id
        ? VENDOR_CONTRACT_SPEC.description
        : `${row.name}: ${row.stages.map((stage) => stage.name).join(' → ')}.`,
    startsWhen:
      row.id === VENDOR_CONTRACT_SPEC.id
        ? VENDOR_CONTRACT_SPEC.startsWhen
        : row.starter === 'schedule'
          ? 'A scheduled trigger starts a run'
          : 'A request starts a run',
    stages: row.stages.map((stage) => stage.name),
    draft: false,
  }))
}
