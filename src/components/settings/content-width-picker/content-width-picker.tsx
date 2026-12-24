import { CONTENT_WIDTHS, type ContentWidth } from '../../../lib/settings/content-width'
import { SectionHeading } from '../section-heading'
import { TileRadioGroup } from '../tile-radio-group'
import type { ContentWidthPickerProps } from '../types'

/** A small window: the top bar, the menu, and a page between its margins. */
function Preview({ wide }: { wide: boolean }) {
  return (
    <span
      aria-hidden
      className="relative block h-[52px] w-full overflow-hidden rounded-control border border-line bg-canvas"
    >
      <span className="absolute inset-x-0 top-0 h-2.5 bg-brand-900" />
      <span className="absolute top-2.5 bottom-0 left-0 w-[12%] border-r border-line bg-panel-solid" />
      <span
        className={`absolute top-4 bottom-1.5 flex flex-col justify-between ${
          wide ? 'right-1.5 left-[15%]' : 'right-[18%] left-[30%]'
        }`}
      >
        {[0, 1, 2].map((row) => (
          <span key={row} className="h-1.5 rounded-xs border border-line bg-panel-solid" />
        ))}
      </span>
    </span>
  )
}

/**
 * Standard or Wide content, each drawn as the window it gives. It is a choice
 * set once rather than a thing to flip per page. Pair it with `useContentWidth`,
 * which persists it and applies it to every page.
 */
export function ContentWidthPicker({
  className = '',
  value,
  onValueChange,
  onChange,
  title = 'Content width',
  description = 'How much of the window your pages use. The menu stays where it is.',
  narrowNote = 'This screen is too narrow for it to change much.',
}: ContentWidthPickerProps) {
  return (
    <section className={className}>
      <SectionHeading title={title} description={description} />
      <TileRadioGroup
        label={title}
        value={value}
        onValueChange={(id) => (onValueChange ?? onChange)?.(id as ContentWidth)}
        className="mt-3 grid-cols-2 max-sm:grid-cols-1"
        options={CONTENT_WIDTHS.map(({ value: id, label, hint }) => ({
          id,
          label,
          hint,
          preview: <Preview wide={id === 'wide'} />,
        }))}
      />
      {narrowNote != null && <p className="mt-2 text-xs text-ink-soft lg:hidden">{narrowNote}</p>}
    </section>
  )
}
