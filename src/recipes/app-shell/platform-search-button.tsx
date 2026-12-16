import { useState } from 'react'
import { TopBarSearch } from '../../components/top-bar/top-bar-search'
import type { Tenant } from '../../fixtures/platform/tenants'
import { buildPlatformSearchGroups } from './platform-search'

/** The shell's search: the bar's own search button, fed with this tenant's pages and actions. */
export function PlatformSearchButton({
  tenant,
  base,
  go,
}: {
  tenant: Tenant
  base: string
  go: (href: string) => void
}) {
  const [query, setQuery] = useState('')
  const groups = buildPlatformSearchGroups({ tenant, base, query, suggestOnEmpty: true, go })
  return <TopBarSearch query={query} onQueryChange={setQuery} groups={groups} />
}
