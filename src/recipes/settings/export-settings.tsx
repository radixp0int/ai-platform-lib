import {
  EXPORT_FORMATS,
  type ConversationExportFormat,
} from '../../chat/components/conversation-export'
import { useFeatureFlags } from '../../lib/settings/useFeatureFlags'
import { DownloadIcon, SlidersIcon } from '../../primitives/icons'
import { EXPORT_OPTIONS } from '../../chat/components/conversation-export/options'
import { ExportChoices } from './export-choices'

export type ConversationExportPolicy = {
  enabled: boolean
  formats: readonly ConversationExportFormat[]
}

export type TenantExportSettings = {
  policy: ConversationExportPolicy
  /** Only supply for an administrator of this tenant. The host saves the policy. */
  onChange?: (policy: ConversationExportPolicy) => void
}

function permittedFormats(policy: ConversationExportPolicy, preferences: ConversationExportPolicy) {
  if (!policy.enabled || !preferences.enabled) return []
  return EXPORT_FORMATS.filter(
    (id) => policy.formats.includes(id) && preferences.formats.includes(id),
  )
}

// Preferences can only narrow the current tenant's policy. Never hydrate that
// policy from the viewer's settings, even briefly when switching tenants.
export function useExportSettings({ policy, onChange }: TenantExportSettings, tenantName: string) {
  const { flags, setFlag, reset } = useFeatureFlags<'enabled' | ConversationExportFormat>({
    storageKey: 'demo-conversation-exports',
    catalogue: [
      {
        id: 'exports',
        title: 'Conversation export',
        features: [
          { id: 'enabled', label: 'Show Export' },
          ...EXPORT_FORMATS.map((id) => ({ id, label: EXPORT_OPTIONS[id].label })),
        ],
      },
    ],
  })
  const preferences = { enabled: flags.enabled, formats: EXPORT_FORMATS.filter((id) => flags[id]) }
  const allowed = policy.enabled ? EXPORT_FORMATS.filter((id) => policy.formats.includes(id)) : []
  return {
    formats: permittedFormats(policy, preferences),
    sections: [
      ...(allowed.length
        ? [
            {
              id: 'exports',
              label: 'Conversation export',
              icon: <DownloadIcon />,
              description: 'Choose which options appear in Chat and Chat history on this device.',
              reset: { label: 'Reset export options', onReset: reset },
              content: <ExportChoices value={preferences} available={allowed} onToggle={setFlag} />,
            },
          ]
        : []),
      ...(onChange
        ? [
            {
              id: 'tenant-exports',
              label: 'Tenant exports',
              icon: <SlidersIcon />,
              description: `Choose which options people at ${tenantName} can use in Chat and Chat history.`,
              content: (
                <ExportChoices
                  admin
                  value={policy}
                  available={EXPORT_FORMATS}
                  onToggle={(id, on) =>
                    onChange(
                      id === 'enabled'
                        ? { ...policy, enabled: on }
                        : {
                            ...policy,
                            formats: EXPORT_FORMATS.filter((format) =>
                              format === id ? on : policy.formats.includes(format),
                            ),
                          },
                    )
                  }
                />
              ),
            },
          ]
        : []),
    ],
  }
}
