import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WORKFLOWS } from '../workflows/fixtures/workflows'
import { VENDOR_CONTRACT_SPEC } from '../workflows/fixtures/vendor-contract-review'
import {
  definitionsFor,
  readWorkflowDrafts,
  saveWorkflowDrafts,
  type WorkflowDefinition,
} from './overview-workflow-data'

const draft: WorkflowDefinition = {
  id: 'document-review',
  name: 'Document review',
  description: 'Review incoming files.',
  startsWhen: 'A file is uploaded',
  stages: ['Intake', 'Review'],
  draft: true,
}

beforeEach(() => sessionStorage.clear())

describe('tenant-scoped workflow drafts', () => {
  it('restores saved definitions for their tenant and keeps other tenants separate', () => {
    const other = { ...draft, name: 'Other tenant workflow' }
    saveWorkflowDrafts('first', [draft])
    saveWorkflowDrafts('second', [other])
    expect(readWorkflowDrafts('first')).toEqual([draft])
    expect(readWorkflowDrafts('second')).toEqual([other])
    expect(readWorkflowDrafts('third')).toBeUndefined()
  })

  it('preserves an intentionally empty list rather than treating it as absent', () => {
    saveWorkflowDrafts('empty', [])
    expect(readWorkflowDrafts('empty')).toEqual([])
  })

  it.each([
    'not json',
    'null',
    '{}',
    '[null]',
    JSON.stringify([{ ...draft, name: 12 }]),
    JSON.stringify([{ ...draft, draft: 'yes' }]),
    JSON.stringify([{ ...draft, stages: 'Review' }]),
    JSON.stringify([{ ...draft, stages: ['Intake', 42] }]),
    JSON.stringify([draft, { id: 'missing-fields' }]),
  ])('ignores invalid stored data: %s', (stored) => {
    vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(stored)
    expect(readWorkflowDrafts('tenant')).toBeUndefined()
  })

  it('continues without persistence when storage cannot be read or written', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage denied', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    })
    expect(readWorkflowDrafts('tenant')).toBeUndefined()
    expect(() => saveWorkflowDrafts('tenant', [draft])).not.toThrow()
  })

  it('returns independent restored values so editing them does not mutate storage', () => {
    saveWorkflowDrafts('tenant', [draft])
    const restored = readWorkflowDrafts('tenant')!
    restored[0].stages.push('Publish')
    expect(readWorkflowDrafts('tenant')![0].stages).toEqual(['Intake', 'Review'])
    expect(draft.stages).toEqual(['Intake', 'Review'])
  })
})

describe('workflow definition previews', () => {
  it('uses the authored vendor definition and copies stage names independently of live runs', () => {
    const source = structuredClone(WORKFLOWS)
    const definitions = definitionsFor(source)
    const vendor = definitions.find((definition) => definition.id === VENDOR_CONTRACT_SPEC.id)!
    expect(vendor.description).toBe(VENDOR_CONTRACT_SPEC.description)
    expect(vendor.startsWhen).toBe(VENDOR_CONTRACT_SPEC.startsWhen)
    expect(vendor.draft).toBe(false)
    vendor.name = 'Edited draft'
    vendor.stages.push('Publish')
    expect(source).toEqual(WORKFLOWS)
  })

  it('describes scheduled triggers and accepts tenants with no workflows', () => {
    const [definition] = definitionsFor([{ ...WORKFLOWS[1], starter: 'schedule' }])
    expect(definition.startsWhen).toMatch(/scheduled/i)
    expect(definition.stages).toEqual(WORKFLOWS[1].stages.map((stage) => stage.name))
    expect(definitionsFor([])).toEqual([])
  })
})
