import { SectionHeading } from '../section-heading'
import { TileRadioGroup } from '../tile-radio-group'
import type { PalettePickerProps } from '../types'

/**
 * Pick a `chat-theme-*` palette.
 *
 * Each card is a real preview rather than a label — the plate is the theme's
 * own dark canvas, the bar its dark panel, the dot the ember `--action` fill
 * those surfaces exist to set off. See PaletteOption for why those are
 * literals and why they are dark values in both modes. The chosen palette's
 * `hint` sits under the cards as a one-line note.
 */
export function PalettePicker({
  className = '',
  options,
  value,
  onValueChange,
  onChange,
  title = 'Palette',
  description = 'The colour of the app. Each card shows the palette on a dark page.',
}: PalettePickerProps) {
  if (options.length === 0) return null
  const active = options.find((o) => o.id === value)
  // Three to a row would strand a fourth card: four go in one row, or two by
  // two where the picker is narrow.
  const columns = options.length === 4 ? 'grid-cols-2 @md:grid-cols-4' : 'grid-cols-3'

  return (
    <section className={`@container ${className}`}>
      <SectionHeading title={title} description={description} />
      <TileRadioGroup
        label={title}
        value={value}
        onValueChange={(id) => (onValueChange ?? onChange)?.(id)}
        className={`mt-3 ${columns}`}
        options={options.map(({ id, label, canvas, panel, action }) => ({
          id,
          label,
          preview: (
            <span
              aria-hidden
              style={{ background: canvas }}
              className="relative block h-[52px] w-full overflow-hidden rounded-control"
            >
              <span
                style={{ background: panel }}
                className="absolute inset-x-2 top-2 h-2.5 rounded-mark"
              />
              <span
                style={{ background: action }}
                className="absolute right-2 bottom-2 size-3.5 rounded-full"
              />
            </span>
          ),
        }))}
      />
      {active?.hint && <p className="mt-2.5 text-ui-xs leading-snug text-ink">{active.hint}</p>}
    </section>
  )
}
