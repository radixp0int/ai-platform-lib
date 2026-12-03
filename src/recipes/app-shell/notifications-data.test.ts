import { describe, expect, it } from 'vitest'
import { INITIAL_TENANTS } from '../../fixtures/platform/tenants'
import { tasksFor } from '../../fixtures/platform/work'
import { notificationsFor } from './notifications-data'

describe('platform notifications', () => {
  it('puts actionable approvals first and routes them to the current tenant tasks page', () => {
    const tenant = INITIAL_TENANTS[0]
    const tasks = tasksFor(tenant)
    const items = notificationsFor(tenant, tasks, '/t/current')
    expect(items.slice(0, tasks.length).map((item) => item.title)).toEqual(
      tasks.map((task) => task.title),
    )
    for (const item of items.slice(0, tasks.length)) {
      expect(item.unread).toBe(true)
      expect(item.href).toBe('/t/current/tasks')
    }
  })

  it('omits ingestion, workflow, and insight events for a Chat-only tenant', () => {
    const tenant = INITIAL_TENANTS[1]
    const items = notificationsFor(tenant, [], '/t/retail')
    expect(items.some((item) => /ingestion|workflows|insights|evaluations/.test(item.href))).toBe(
      false,
    )
    expect(items.some((item) => item.href === '/t/retail/chat')).toBe(true)
    expect(items.some((item) => item.href === '/tenants')).toBe(true)
  })

  it('does not mark historical items or minor notices unread', () => {
    const items = notificationsFor(INITIAL_TENANTS[0], [], '/t/current')
    expect(
      items.filter((item) => item.id.startsWith('recent-')).every((item) => !item.unread),
    ).toBe(true)
    expect(items.find((item) => item.id === 'need-tenant')?.unread).toBe(false)
    expect(items.find((item) => item.id === 'need-ingestion')?.unread).toBe(true)
  })

  it('returns stable, unique identities and fresh values for host-owned read state', () => {
    const first = notificationsFor(INITIAL_TENANTS[0], [], '/t/current')
    const second = notificationsFor(INITIAL_TENANTS[0], [], '/t/current')
    expect(first.map((item) => item.id)).toEqual(second.map((item) => item.id))
    expect(new Set(first.map((item) => item.id)).size).toBe(first.length)
    first.find((item) => item.unread)!.unread = false
    expect(second.find((item) => item.id === 'need-ingestion')?.unread).toBe(true)
  })
})
