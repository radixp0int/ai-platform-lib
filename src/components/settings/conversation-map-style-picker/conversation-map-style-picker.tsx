import {
  CONVERSATION_MAP_STYLES,
  type ConversationMapStyle,
} from '../../../lib/settings/conversation-map'
import { SectionHeading } from '../section-heading'
import { TileRadioGroup } from '../tile-radio-group'
import type { ConversationMapStylePickerProps } from '../types'

/** A chat in a window, with the map drawn where that style puts it. */
function Preview({ style }: { style: ConversationMapStyle }) {
  return (
    <span
      aria-hidden
      className="relative block h-[52px] w-full overflow-hidden rounded-control border border-line bg-canvas"
    >
      <span className="absolute top-2 right-[34%] left-2 flex flex-col gap-1">
        <span className="h-2 w-3/5 self-end rounded-full bg-bubble" />
        <span className="h-1 w-full rounded-full bg-ink-soft/30" />
        <span className="h-1 w-4/5 rounded-full bg-ink-soft/30" />
        <span className="h-1 w-[90%] rounded-full bg-ink-soft/30" />
      </span>
      {style === 'outline' ? (
        <span className="absolute inset-y-0 right-0 flex w-[28%] flex-col justify-center gap-1.5 border-l border-line bg-panel-solid px-1.5">
          {[true, false, false].map((here, row) => (
            <span key={row} className="flex items-center gap-1">
              <span
                className={`size-1.5 flex-none rounded-full border ${here ? 'border-accent bg-accent' : 'border-ink-soft/60'}`}
              />
              <span className="h-0.5 flex-1 rounded-full bg-ink-soft/40" />
            </span>
          ))}
        </span>
      ) : (
        <>
          <span className="absolute top-1.5 right-1.5 size-3.5 rounded-xs border border-line bg-panel-solid" />
          <span className="absolute top-6 right-1.5 h-5 w-[22%] rounded-xs border border-accent/60 bg-panel-solid" />
        </>
      )}
    </span>
  )
}

/**
 * Outline or Hover corner, each drawn as the chat it gives. Show it beside the
 * Conversation map switch, once the switch is on. `title`, `description` and
 * `labels` rename the heading and either style.
 */
export function ConversationMapStylePicker({
  className = '',
  value,
  onValueChange,
  onChange,
  title = 'Map style',
  description,
  labels,
}: ConversationMapStylePickerProps) {
  return (
    <section className={className}>
      <SectionHeading title={title} description={description} />
      <TileRadioGroup
        label={title}
        value={value}
        onValueChange={(id) => (onValueChange ?? onChange)?.(id as ConversationMapStyle)}
        className="mt-3 grid-cols-2 max-sm:grid-cols-1"
        options={CONVERSATION_MAP_STYLES.map(({ value: id, label, hint }) => ({
          id,
          label: labels?.[id]?.label ?? label,
          hint: labels?.[id]?.hint ?? hint,
          preview: <Preview style={id} />,
        }))}
      />
    </section>
  )
}
