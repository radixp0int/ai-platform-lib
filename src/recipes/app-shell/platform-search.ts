import type { OmniboxGroup } from '../../components/omnibox'
import type { Tenant } from '../../fixtures/platform/tenants'
import { APP_NAME } from '../../fixtures/platform/user'
import { areasFor, hrefFor } from '../overview/overview-data'

/** Shared destinations and word matching for Home and the global search. */
export function buildPlatformSearchGroups({
  tenant,
  base,
  query,
  go,
  suggestOnEmpty = false,
}: {
  tenant: Tenant
  base: string
  query: string
  go: (href: string) => void
  suggestOnEmpty?: boolean
}): OmniboxGroup[] {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length && !suggestOnEmpty) return []
  const areas = areasFor(tenant)
  const matches = (text: string) => words.every((word) => text.toLocaleLowerCase().includes(word))
  const pages = [
    { label: 'Overview', path: '/home' },
    ...areas.map((area) => ({ label: area.name, path: area.path })),
    { label: 'Tasks', path: '/tasks' },
    { label: 'Notifications', path: '/notifications' },
  ].filter((page) => matches(page.label))
  const actions = words.length
    ? areas
        .flatMap((area) =>
          area.actions
            .filter((action) => matches(`${action.label} ${area.name} ${area.short}`))
            .map((action) => ({ area, action })),
        )
        .slice(0, 5)
    : []

  return [
    ...(words.length && tenant.spaces.includes('chat')
      ? [
          {
            id: 'ask',
            label: 'Ask',
            items: [
              {
                id: 'ask',
                label: `Ask ${APP_NAME}: “${query.trim()}”`,
                onSelect: () => go(`${base}/chat`),
              },
            ],
          },
        ]
      : []),
    ...(pages.length
      ? [
          {
            id: 'pages',
            label: words.length ? 'Pages' : 'Go to a page',
            items: pages.map((page) => ({
              id: `page-${page.path}`,
              label: page.label,
              onSelect: () => go(hrefFor(base, page.path)),
            })),
          },
        ]
      : []),
    ...(actions.length
      ? [
          {
            id: 'go',
            label: 'Go to',
            items: actions.map(({ area, action }) => ({
              id: `${area.id}-${action.label}`,
              label: action.label,
              hint: area.name,
              onSelect: () => go(hrefFor(base, action.path)),
            })),
          },
        ]
      : []),
  ]
}
