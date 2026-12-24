import { useState } from 'react'
import {
  ConversationExportSettings,
  resolveConversationExports,
  type ConversationExportSettingsProps,
  type ConversationExportPolicy,
  type ConversationExportWording,
  type ExportPreferences,
} from '../../chat/components/conversation-export'
import { readJSON, resolveStorage, write } from '../../lib/settings/safeStorage'
import { DownloadIcon, SlidersIcon } from '../../primitives/icons'
import { ExportChoices } from './export-choices'

export type TenantExportSettings = {
  policy: ConversationExportPolicy | null
  wording?: ConversationExportWording
  /** Supply controlled data for a host store. Omit for local demo preferences. */
  preferences?: Omit<ConversationExportSettingsProps, 'policy' | 'wording'>
  /** Only supply for an administrator. The host saves the policy. */
  onChange?: (policy: ConversationExportPolicy) => void
}

export function useExportSettings(
  { policy, preferences, onChange, wording }: TenantExportSettings,
  tenantId: string,
) {
  const key = 'demo-conversation-exports:' + tenantId
  const [local, setLocal] = useState<Record<string, ExportPreferences>>({})
  const current =
    local[key] ?? (preferences ? {} : (readJSON<ExportPreferences>(resolveStorage(), key) ?? {}))
  const props: ConversationExportSettingsProps = {
    policy,
    ...(preferences ?? {
      values: current,
      onValueChange: (changes: ExportPreferences) => {
        const next = { ...current, ...changes }
        write(resolveStorage(), key, JSON.stringify(next))
        setLocal((old) => ({ ...old, [key]: next }))
      },
    }),
  }
  const state = resolveConversationExports(props)
  return {
    formats: state.formats,
    wording,
    sections: [
      ...(state.available.length
        ? [
            {
              id: 'exports',
              label: 'Conversation export',
              icon: <DownloadIcon />,
              description: 'Choose which options appear in Chat and Chat history.',
              reset: state.reset
                ? { label: 'Reset export options', onReset: state.reset }
                : undefined,
              content: <ConversationExportSettings {...props} wording={wording} />,
            },
          ]
        : []),
      ...(policy && onChange
        ? [
            {
              id: 'tenant-exports',
              label: 'Export permissions',
              icon: <SlidersIcon />,
              description:
                'Turn off a switch to hide an option. For visible options, let users choose or lock the setting on or off.',
              content: <ExportChoices wording={wording} value={policy} onChange={onChange} />,
            },
          ]
        : []),
    ],
  }
}
