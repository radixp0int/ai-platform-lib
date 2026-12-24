import { QUEUE_STYLES, type QueueStyle } from '../../../lib/settings/queue-style'
import { SectionHeading } from '../section-heading'
import { TileRadioGroup } from '../tile-radio-group'
import type { QueueStylePickerProps } from '../types'

/** The composer with its queue above it: a full dock or a short strip. */
function Preview({ style }: { style: QueueStyle }) {
  return (
    <span
      aria-hidden
      className="relative flex h-[52px] w-full flex-col justify-end gap-1 overflow-hidden rounded-control border border-line bg-canvas p-1.5"
    >
      {style === 'advanced' ? (
        <span className="flex flex-col gap-0.5 rounded-xs border border-line bg-panel-solid p-1">
          <span className="flex items-center gap-1">
            <span className="h-0.5 w-3 rounded-full bg-ink-soft/60" />
            <span className="flex-1" />
            <span className="h-0.5 w-2 rounded-full bg-ink-soft/40" />
            <span className="h-0.5 w-2 rounded-full bg-ink-soft/40" />
          </span>
          {[true, false].map((first) => (
            <span key={String(first)} className="flex items-center gap-1">
              <span
                className={`h-2 w-0.5 rounded-full ${first ? 'bg-marker' : 'bg-transparent'}`}
              />
              <span className="h-0.5 flex-1 rounded-full bg-ink-soft/40" />
              <span className="size-1 rounded-full bg-ink-soft/40" />
            </span>
          ))}
        </span>
      ) : (
        <span className="flex flex-col gap-0.5 rounded-xs border border-line bg-panel-solid p-1">
          <span className="h-0.5 w-4 rounded-full bg-ink-soft/60" />
          <span className="flex items-center gap-1">
            <span className="h-2 w-0.5 rounded-full bg-marker" />
            <span className="h-0.5 flex-1 rounded-full bg-ink-soft/40" />
          </span>
        </span>
      )}
      <span className="h-2.5 w-full rounded-xs border border-line bg-panel-solid" />
    </span>
  )
}

/**
 * Advanced or Simple, each drawn as the queue it gives. Show it beside the
 * Queueing switch, once the switch is on. `title`, `description` and `labels`
 * rename the heading and either style.
 */
export function QueueStylePicker({
  className = '',
  value,
  onValueChange,
  onChange,
  title = 'Queue style',
  description,
  labels,
}: QueueStylePickerProps) {
  return (
    <section className={className}>
      <SectionHeading title={title} description={description} />
      <TileRadioGroup
        label={title}
        value={value}
        onValueChange={(id) => (onValueChange ?? onChange)?.(id as QueueStyle)}
        className="mt-3 grid-cols-2 max-sm:grid-cols-1"
        options={QUEUE_STYLES.map(({ value: id, label, hint }) => ({
          id,
          label: labels?.[id]?.label ?? label,
          hint: labels?.[id]?.hint ?? hint,
          preview: <Preview style={id} />,
        }))}
      />
    </section>
  )
}
