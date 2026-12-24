import {
  EXPORT_FORMATS,
  type ConversationExportPolicy,
  type ExportPreference,
} from '../../chat/components/conversation-export'
import {
  exportOption,
  type ConversationExportWording,
} from '../../chat/components/conversation-export/options'
import { Select } from '../../primitives/select'
import { Switch } from '../../primitives/switch'

export function ExportChoices({
  value,
  wording,
  onChange,
}: {
  wording?: ConversationExportWording
  value: ConversationExportPolicy
  onChange: (policy: ConversationExportPolicy) => void
}) {
  function permission(id: ExportPreference, name: string) {
    const forced = value.locked?.[id]
    return (
      <Select
        aria-label={name + ' permission'}
        className="w-40 shrink-0"
        size="sm"
        value={forced === undefined ? 'choice' : forced ? 'on' : 'off'}
        options={[
          { value: 'choice', label: 'User choice' },
          { value: 'on', label: 'Locked on' },
          { value: 'off', label: 'Locked off' },
        ]}
        onValueChange={(mode) => {
          const locked = { ...value.locked }
          if (mode === 'choice') delete locked[id]
          else locked[id] = mode === 'on'
          onChange({ ...value, locked })
        }}
      />
    )
  }
  return (
    <div className="divide-y divide-line">
      <div className="flex items-center gap-4 pb-4">
        <Switch
          className="flex-1"
          label="Allow conversation export"
          description="Turn off to hide Export and its settings for everyone."
          checked={value.enabled}
          onCheckedChange={(enabled) => onChange({ ...value, enabled })}
        />
        {value.enabled && permission('enabled', 'Show Export')}
      </div>
      {value.enabled && (
        <div className="space-y-5 pt-5">
          {EXPORT_FORMATS.map((id) => {
            const { label, hint } = exportOption(id, wording)
            const allowed = value.formats.includes(id)
            return (
              <div key={id} className="flex items-center gap-4">
                <Switch
                  className="flex-1"
                  label={label}
                  description={allowed ? hint : 'Hidden from users'}
                  checked={allowed}
                  onCheckedChange={(on) =>
                    onChange({
                      ...value,
                      formats: EXPORT_FORMATS.filter((format) =>
                        format === id ? on : value.formats.includes(format),
                      ),
                    })
                  }
                />
                {allowed && permission(id, label)}
              </div>
            )
          })}
          {!value.formats.length && (
            <p role="status" className="text-ui text-ink-soft">
              Export stays hidden until you select an option.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
