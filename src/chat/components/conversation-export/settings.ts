import type { ConversationExportWording } from './options'
import { EXPORT_FORMATS, type ConversationExportFormat } from './transcript'

export type ExportPreference = 'enabled' | ConversationExportFormat
export type ExportPreferences = Partial<Record<ExportPreference, boolean>>

export type ConversationExportPolicy = {
  enabled: boolean
  /** Omitted formats are hidden, even if a saved preference or lock says otherwise. */
  formats: readonly ConversationExportFormat[]
  /** A boolean forces that value. Omit the key to let the viewer choose. */
  locked?: ExportPreferences
}

export type ConversationExportSettingsProps = {
  className?: string
  /** Replaces the labels and hints of the formats. */
  wording?: ConversationExportWording
  /** Pass null until the current viewer's data has loaded. */
  policy: ConversationExportPolicy | null
  /** The viewer's own choices. Pass `null` until they have loaded. */
  values: ExportPreferences | null
  /** Receives editable changes only. Omit for a read-only view. */
  onValueChange?: (changes: ExportPreferences) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (changes: ExportPreferences) => void
}

/** Derive both controls and menu from the same snapshot. Never persist policy overrides. */
export function resolveConversationExports({
  policy,
  values,
  onValueChange,
  onChange,
}: ConversationExportSettingsProps) {
  const change = onValueChange ?? onChange
  const available =
    policy?.enabled && values ? EXPORT_FORMATS.filter((id) => policy.formats.includes(id)) : []
  const visible = available.length > 0
  const checked = (id: ExportPreference) => policy?.locked?.[id] ?? values?.[id] ?? true
  const editable = (id: ExportPreference) =>
    visible &&
    !!change &&
    (id === 'enabled' || available.includes(id)) &&
    policy?.locked?.[id] === undefined
  const enabled = visible && checked('enabled')
  const keys: ExportPreference[] = ['enabled', ...available]
  const unlocked = policy?.locked?.enabled === false ? [] : keys.filter(editable)
  return {
    available,
    enabled,
    formats: enabled ? available.filter(checked) : [],
    checked,
    editable,
    set(id: ExportPreference, on: boolean) {
      if (editable(id) && (enabled || id === 'enabled')) change?.({ [id]: on })
    },
    reset: unlocked.length
      ? () => change?.(Object.fromEntries(unlocked.map((id) => [id, true])))
      : undefined,
  }
}
