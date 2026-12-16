import type { ConversationExportFormat } from '../../chat/components/conversation-export'
import { EXPORT_OPTIONS } from '../../chat/components/conversation-export/options'
import { Switch } from '../../primitives/switch'
import type { ConversationExportPolicy } from './export-settings'

export function ExportChoices({
  value,
  available,
  onToggle,
  admin,
}: {
  value: ConversationExportPolicy
  available: readonly ConversationExportFormat[]
  onToggle: (id: 'enabled' | ConversationExportFormat, on: boolean) => void
  admin?: boolean
}) {
  return (
    <div className="divide-y divide-line">
      <Switch
        className="flex-row-reverse justify-between pb-4"
        label={
          <span className="text-sm font-bold">
            {admin ? 'Allow conversation export' : 'Show Export'}
          </span>
        }
        description={
          admin
            ? 'Turn off to hide Export and its settings for everyone.'
            : 'Turn off to hide the menu without losing your choices.'
        }
        checked={value.enabled}
        onChange={(on) => onToggle('enabled', on)}
      />
      {value.enabled && (
        <div className="space-y-5 pt-5">
          {available.map((id) => {
            const { label, hint, icon: Icon } = EXPORT_OPTIONS[id]
            return (
              <div key={id} className="flex items-start gap-3">
                <Icon className="mt-1 shrink-0 text-ink-soft" width={18} height={18} />
                <Switch
                  className="flex-1 flex-row-reverse justify-between"
                  label={<span className="text-ui font-semibold">{label}</span>}
                  description={hint}
                  checked={value.formats.includes(id)}
                  onChange={(on) => onToggle(id, on)}
                />
              </div>
            )
          })}
          {!available.some((id) => value.formats.includes(id)) && (
            <p role="status" className="text-ui text-ink-soft">
              Export stays hidden until you select an option.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
