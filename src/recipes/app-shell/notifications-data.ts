import type { Tenant } from '../../fixtures/platform/tenants'
import type { Task } from '../../fixtures/platform/work'
import { AREAS, NEEDS, RECENT, areasFor, hrefFor } from '../overview/overview-data'

export type PlatformNotification = {
  id: string
  title: string
  detail: string
  href: string
  unread: boolean
}

/** Demo events use the same tenant areas and approvals shown on Overview. */
export function notificationsFor(
  tenant: Tenant,
  tasks: Task[],
  base: string,
): PlatformNotification[] {
  const has = new Set(areasFor(tenant).map((area) => area.id))
  return [
    ...tasks.map((task) => ({
      id: `task-${task.id}`,
      title: task.title,
      detail: `${task.run.title} · Waiting on you`,
      href: `${base}/tasks`,
      unread: true,
    })),
    ...NEEDS.filter((need) => has.has(need.area)).map((need) => ({
      id: `need-${need.area}`,
      title: need.title,
      detail: need.meta,
      href: hrefFor(base, AREAS[need.area].path),
      unread: !need.minor,
    })),
    ...RECENT.filter((item) => has.has(item.area)).map((item, index) => ({
      id: `recent-${item.area}-${index}`,
      title: item.name,
      detail: `${item.status} · ${item.when}`,
      href: hrefFor(base, AREAS[item.area].path),
      unread: false,
    })),
  ]
}
