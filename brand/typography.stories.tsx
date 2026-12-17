import type { Meta, StoryObj } from '@storybook/react-vite'

// The type the library is set in: the family, the weights components use, and
// the size scale they take their text size from.
const meta = {
  title: 'Brand/Typography',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const WEIGHTS = [
  { value: 400, label: 'Regular', className: 'font-normal', use: 'Body text' },
  { value: 500, label: 'Medium', className: 'font-medium', use: 'Quiet labels, unselected items' },
  { value: 600, label: 'Semibold', className: 'font-semibold', use: 'Names, links, most labels' },
  { value: 700, label: 'Bold', className: 'font-bold', use: 'Buttons, titles, selected items' },
]

export const Family: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-2">
        <span className="text-ui-small text-ink-soft">--font-brand</span>
        <p className="text-5xl font-bold tracking-tight text-ink-strong">Nunito Sans</p>
        <p className="max-w-2xl text-body leading-6 text-ink">
          One family for everything. A palette may name a different face through{' '}
          <code className="text-ui-small">--font-brand-family</code>, and a display face for large
          headings through <code className="text-ui-small">--font-display-family</code>. Monospace
          is the system's, used for code, ids and timings.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-bold text-ink-strong">Weights</h2>
        <div className="flex flex-col divide-y divide-line rounded-surface border border-line bg-panel-solid">
          {WEIGHTS.map((weight) => (
            <div key={weight.value} className="flex items-baseline gap-6 px-5 py-3.5">
              <span className="w-28 shrink-0 text-ui-small text-ink-soft tabular-nums">
                {weight.value} {weight.label}
              </span>
              <span className={`min-w-0 flex-1 text-xl text-ink-strong ${weight.className}`}>
                Waiting on your approval
              </span>
              <span className="w-64 shrink-0 text-ui-small text-ink-soft max-md:hidden">
                {weight.use}
              </span>
            </div>
          ))}
        </div>
        <p className="max-w-3xl text-ui-small leading-5 text-ink-soft">
          The font is loaded from 300 to 700. Components also ask for 800 (
          <code>font-extrabold</code>) in places; with no 800 face loaded, the browser draws those
          at 700.
        </p>
      </section>
    </div>
  ),
}

// The steps in brand/tokens.css. Text takes its size from one of these classes, never a
// fixed pixel value. The pixel sizes are at a 16px root: the steps are rem-based.
const SIZES = [
  {
    px: 50,
    step: 'text-display-2xl',
    className: 'font-bold tracking-tight',
    use: 'The greeting on a wide screen',
  },
  {
    px: 42,
    step: 'text-display-xl',
    className: 'font-bold tracking-tight',
    use: 'The greeting on a tablet',
  },
  {
    px: 34,
    step: 'text-display-lg',
    className: 'font-bold tracking-tight',
    use: 'A stat figure on a page, a centred band title',
  },
  {
    px: 30,
    step: 'text-display-md',
    className: 'font-bold tracking-tight',
    use: 'The greeting on a phone, a stat figure in a card',
  },
  {
    px: 28,
    step: 'text-page-heading',
    className: 'font-bold tracking-tight',
    use: 'A page heading',
  },
  {
    px: 26,
    step: 'text-display-sm',
    className: 'font-bold tracking-tight',
    use: 'A band title, a page subheading',
  },
  {
    px: 22,
    step: 'text-display-xs',
    className: 'font-bold tracking-tight',
    use: 'A run or article title, a compact stat figure',
  },
  {
    px: 18,
    step: 'text-section-heading',
    className: 'font-bold tracking-tight',
    use: 'A section or panel heading',
  },
  { px: 15, step: 'text-body', className: '', use: 'Reading text: an answer, a description' },
  { px: 14, step: 'text-sm', className: '', use: 'Titles and table text' },
  { px: 13.5, step: 'text-ui', className: '', use: 'Controls, cards, panels, table rows' },
  { px: 13, step: 'text-ui-small', className: '', use: 'Inputs, selects, medium buttons' },
  { px: 12.5, step: 'text-ui-compact', className: '', use: 'Compact interface text' },
  { px: 12, step: 'text-xs', className: '', use: 'Tooltips, captions, notes' },
  {
    px: 11,
    step: 'text-label',
    className: 'font-bold tracking-[0.14em] uppercase',
    use: 'Small labels',
  },
  {
    px: 10.5,
    step: 'text-label-small',
    className: 'font-bold tracking-[0.14em] uppercase',
    use: 'Small caps labels',
  },
  { px: 10, step: 'text-2xs', className: '', use: 'The smallest heading size' },
]

export const Sizes: Story = {
  render: () => (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-bold text-ink-strong">The type scale</h2>
      <p className="max-w-3xl text-ui-small leading-5 text-ink-soft">
        13px is the size the interface is built around, with 11 to 12.5px for supporting detail.
        Larger sizes are rare and reserved for titles and figures. Pick the nearest step instead of
        writing a fixed size.
      </p>
      <div className="flex flex-col divide-y divide-line rounded-surface border border-line bg-panel-solid">
        {SIZES.map((size) => (
          <div key={size.px} className="flex items-baseline gap-6 px-5 py-3">
            <span className="w-64 shrink-0 text-ui-small text-ink-soft tabular-nums">
              {size.step} · {size.px}px
            </span>
            <span
              className={`min-w-0 flex-1 truncate text-ink-strong ${size.step} ${size.className}`}
            >
              Vendor contract review
            </span>
            <span className="w-80 shrink-0 text-ui-small text-ink-soft max-md:hidden">
              {size.use}
            </span>
          </div>
        ))}
      </div>
    </section>
  ),
}
