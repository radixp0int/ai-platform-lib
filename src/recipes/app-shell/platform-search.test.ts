import { describe, expect, it, vi } from 'vitest'
import type { Tenant } from '../../fixtures/platform/tenants'
import { buildPlatformSearchGroups } from './platform-search'
import { APP_NAME } from '../../fixtures/platform/user'

const tenant: Tenant = {
  id: 'example',
  name: 'Example',
  initials: 'EX',
  status: 'active',
  spaces: ['chat', 'ingestion', 'workflows', 'insights'],
  contact: 'Example user',
  created: '2026-01-01',
}
const base = '/t/example'

function search(query: string, overrides: Partial<Tenant> = {}, suggestOnEmpty = false) {
  const go = vi.fn()
  const groups = buildPlatformSearchGroups({
    tenant: { ...tenant, ...overrides },
    base,
    query,
    go,
    suggestOnEmpty,
  })
  return { groups, go, items: groups.flatMap((group) => group.items) }
}

describe('shared platform search', () => {
  it('keeps the landing field empty until typing, while global search offers destinations on focus', () => {
    expect(search('  ').groups).toEqual([])
    const { groups, items } = search('', {}, true)
    expect(groups.map((group) => group.id)).toEqual(['pages'])
    expect(items.map((item) => item.label)).toEqual(
      expect.arrayContaining(['Overview', 'Chat', 'Tasks', 'Notifications']),
    )
  })

  it('matches all query words, regardless of case or extra spaces, and routes the selected action', () => {
    const { items, go } = search('  UPLOAD   ingestion  ')
    const upload = items.find((item) => item.label === 'Upload documents')!
    expect(upload).toBeDefined()
    expect(items.some((item) => item.label === 'Create workflow')).toBe(false)
    upload.onSelect()
    expect(go).toHaveBeenCalledExactlyOnceWith(`${base}/ingestion/new`)
  })

  it('never suggests pages or actions for spaces the tenant does not have', () => {
    const { items } = search('', { spaces: ['chat'] }, true)
    for (const label of ['Ingestion', 'Insights', 'Workflows Studio', 'Chat Config'])
      expect(items.map((item) => item.label)).not.toContain(label)
    expect(
      search('upload', { spaces: ['chat'] }).items.some(
        (item) => item.label === 'Upload documents',
      ),
    ).toBe(false)
  })

  it('offers Ask only when Chat is available, with the trimmed query', () => {
    const { groups, go } = search('  source ownership  ')
    const ask = groups.find((group) => group.id === 'ask')!.items[0]
    expect(ask.label).toBe(`Ask ${APP_NAME}: “source ownership”`)
    ask.onSelect()
    expect(go).toHaveBeenCalledWith(`${base}/chat`)
    expect(search('unmatched phrase', { spaces: [] }).items).toEqual([])
  })

  it('routes tenant administration globally rather than adding a tenant prefix', () => {
    const { items, go } = search('tenant admin')
    items.find((item) => item.label === 'Tenant Admin')!.onSelect()
    expect(go).toHaveBeenCalledExactlyOnceWith('/tenants')
  })

  it('limits action suggestions and keeps option identities distinct', () => {
    const { groups, items } = search('a')
    expect(groups.find((group) => group.id === 'go')!.items).toHaveLength(5)
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length)
  })
})
