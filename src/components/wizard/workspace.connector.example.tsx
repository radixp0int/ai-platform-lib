import { CodeEditor } from '../code-editor'
import { Button } from '../../primitives/button'
import { TrashIcon } from '../../primitives/icons'
import { Select } from '../../primitives/select'
import { TextInput } from '../../primitives/text-input'
import { KIND_OPTIONS, labelClass, starter, type Connector } from './workspace.model.example'

export function ConnectorCard({
  connector,
  onValueChange,
  onRemove,
}: {
  connector: Connector
  onValueChange: (next: Connector) => void
  onRemove: () => void
}) {
  const label = connector.name.trim() || 'connector'
  return (
    <li className="flex flex-col gap-3 rounded-surface border border-line bg-panel-solid p-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto] sm:items-end">
        <label className={labelClass}>
          Connector name
          <TextInput
            value={connector.name}
            onChange={(event) => onValueChange({ ...connector, name: event.target.value })}
            placeholder="Orders API"
          />
        </label>
        <Select
          label="Type"
          options={KIND_OPTIONS}
          value={connector.kind}
          onValueChange={(value) => {
            const kind = KIND_OPTIONS.find((option) => option.value === value)?.value ?? 'rest'
            // A new type starts from its own sample, unless the person has already written their own.
            const untouched = connector.config === starter(connector.kind)
            onValueChange({
              ...connector,
              kind,
              config: untouched ? starter(kind) : connector.config,
            })
          }}
        />
        <Button
          icon={<TrashIcon width={16} height={16} />}
          variant="ghost"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
        >
          Remove
        </Button>
      </div>
      <CodeEditor
        label={`Configuration for ${label}`}
        title="config.json"
        language="json"
        value={connector.config}
        onValueChange={(config) => onValueChange({ ...connector, config })}
        showFind={false}
        showOptions={false}
        className="h-48"
      />
    </li>
  )
}
