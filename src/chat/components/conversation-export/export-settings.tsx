import { Switch } from '../../../primitives/switch'
import { exportOption } from './options'
import {
  resolveConversationExports,
  type ConversationExportSettingsProps,
  type ExportPreference,
} from './settings'

/** Controlled preferences for the current viewer. Render in a SettingsDialog section. */
export function ConversationExportSettings(props: ConversationExportSettingsProps) {
  const state = resolveConversationExports(props)
  if (!state.available.length) return null
  function control(id: ExportPreference, label: string, hint: string) {
    const disabled = !state.editable(id)
    return (
      <Switch
        className="flex-1 flex-row-reverse justify-between"
        label={<span className="text-ui font-semibold">{label}</span>}
        description={
          <>
            {hint}
            {disabled && (
              <span className="mt-1 block font-semibold text-ink">
                {props.policy?.locked?.[id] !== undefined
                  ? 'Managed by your organization'
                  : 'Read only'}
              </span>
            )}
          </>
        }
        checked={state.checked(id)}
        disabled={disabled}
        onCheckedChange={(on) => state.set(id, on)}
      />
    )
  }
  return (
    <div className={`space-y-5 ${props.className ?? ''}`}>
      {control('enabled', 'Show Export', 'Turn off to hide the menu without losing your choices.')}
      {state.enabled && (
        <div className="space-y-5 border-t border-line pt-5">
          {state.available.map((id) => {
            const { label, hint, icon: Icon } = exportOption(id, props.wording)
            return (
              <div key={id} className="flex items-start gap-3">
                <Icon className="mt-1 shrink-0 text-ink-soft" width={18} height={18} />
                {control(id, label, hint)}
              </div>
            )
          })}
          {!state.formats.length && (
            <p role="status" className="text-ui text-ink-soft">
              Export is hidden because all options are off.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
