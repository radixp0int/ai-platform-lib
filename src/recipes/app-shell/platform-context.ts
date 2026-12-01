import { createContext, useContext } from 'react'
import type { Tenant } from '../../fixtures/platform/tenants'
import type { Run, Task } from '../../fixtures/platform/work'
import type { DemoSettingsSection } from '../settings/settings-dialog'

/** What the shell hands the pages it hosts. */
export type PlatformValue = {
  /** The tenant in the URL — or, on `/tenants`, the one last used. */
  tenant: Tenant
  /** Every tenant. */
  tenants: Tenant[]
  /** `/t/<tenant>` — prefix for links inside the tenant. */
  base: string
  runs: Run[]
  tasks: Task[]
  /** Client-side navigation, for buttons that are not anchors. */
  go: (href: string) => void
  /** Opens Settings on a section. `features` exists on the chat page only. */
  openSettings: (section: DemoSettingsSection) => void
}

export const PlatformContext = createContext<PlatformValue | null>(null)

export function usePlatform(): PlatformValue {
  const value = useContext(PlatformContext)
  if (!value) throw new Error('usePlatform must be used inside PlatformShell')
  return value
}
