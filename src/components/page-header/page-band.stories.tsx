import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { Button } from '../../primitives/button'
import { PageBand } from './page-band'
import type { PageBandStat } from './types'

const stats: PageBandStat[] = [
  { label: 'Active', value: '9', note: 'Signed in this month', onSelect: fn() },
  {
    label: 'Waiting on an invite',
    value: '3',
    note: 'Oldest sent 23 days ago',
    onSelect: fn(),
  },
  {
    label: 'Suspended',
    value: '2',
    note: 'Nobody can sign in',
    onSelect: fn(),
  },
  {
    label: 'Seats in use',
    value: '1,198 of 1,535',
    note: '78% of paid seats in use',
  },
]

/** Stands in for the page's first card, to show how it lifts over the band. */
function Body() {
  return (
    <section
      aria-label="All tenants"
      className="flex min-h-64 flex-col gap-2 rounded-[14px] bg-panel-solid p-5 shadow-[0_0_0_1px_var(--line),0_18px_40px_-22px_var(--shadow-menu)]"
    >
      <h2 className="text-[15px] font-extrabold text-ink-strong">All tenants</h2>
      <p className="text-[12.5px] text-ink-soft">14 tenants · sorted by name, A to Z</p>
    </section>
  )
}

const meta = {
  title: 'Components/Page band',
  component: PageBand,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  args: {
    title: 'Tenants',
    description: 'Every organisation, its plan and its seats.',
    breadcrumbs: [
      { label: 'Overview', href: '#overview' },
      { label: 'Govern' },
      { label: 'Tenant Admin', href: '#tenant-admin' },
    ],
    details: { summary: '5 need a look', stats },
    actions: (
      <>
        <Button variant="inverse">Import from CSV</Button>
        <Button variant="inverse-solid">Add a tenant</Button>
      </>
    ),
    children: <Body />,
  },
} satisfies Meta<typeof PageBand>
export default meta
type Story = StoryObj<typeof meta>

/** The band as Finals 2.0 draws it: trail, title, a line with the Details link, actions on the right. */
export const Default: Story = {}

/** Details open: the strip of figures under the title. A figure with `onSelect` is a button. */
export const DetailsOpen: Story = {
  args: { details: { summary: '5 need a look', stats, defaultOpen: true } },
}

/** With nothing waiting on anyone, the link is just "Show details". */
export const NothingNeedsAnyone: Story = {
  args: { details: { stats } },
}

/** A plain band: a title and a line, no trail, no actions, no details. */
export const TitleOnly: Story = {
  args: {
    title: 'Chat history',
    description: '24 conversations · 2 pinned · most recent first',
    breadcrumbs: undefined,
    details: undefined,
    actions: <Button variant="inverse-solid">New chat</Button>,
  },
}

/** In dark mode the band is a dark panel; the white primary and the amber count read the same. */
export const Dark: Story = {
  args: { details: { summary: '5 need a look', stats, defaultOpen: true } },
  globals: { mode: 'dark' },
}

/**
 * The glass on the band, by default `glass="corner"`: a gradient that starts at
 * the top bar's colour, and dots that pulse toward the bottom-right corner. The
 * rest of the band is flat.
 */
export const Corner: Story = {
  args: { glass: 'corner' },
}

/** `glass="pool"`: a soft pool of light follows the pointer, and drifts when it is elsewhere. */
export const Pool: Story = {
  args: { glass: 'pool' },
}

/** Both in dark mode: the same dots on the dark panel's gradient. */
export const PoolDark: Story = {
  args: { glass: 'pool' },
  globals: { mode: 'dark' },
}

/** `glass={false}` keeps the flat band, for a page that wants none of it. */
export const Flat: Story = {
  args: { glass: false },
}

/** `align="center"`: a greeting over one centred column, the trail kept at the start. */
export const Centred: Story = {
  args: {
    align: 'center',
    title: 'What should we work on, John?',
    description: 'It reads everything this tenant has connected: 14 sources, 1,171 documents.',
    breadcrumbs: [{ label: 'Overview', href: '#overview' }, { label: 'Use' }],
    details: undefined,
    actions: undefined,
  },
}

/**
 * `placement="middle"`: the band grows with the window, so the box lifted over it
 * sits in the middle of the screen. A new chat starts like this.
 */
export const Middle: Story = {
  args: {
    ...Centred.args,
    placement: 'middle',
    children: (
      <div className="mx-auto max-w-[760px] rounded-surface border border-line bg-panel-solid p-4 shadow-lg">
        <textarea
          aria-label="Message"
          placeholder="Ask anything"
          rows={4}
          className="w-full resize-none bg-transparent text-ink-strong outline-none"
        />
      </div>
    ),
  },
  parameters: { layout: 'fullscreen' },
}

/**
 * `footer` is a row along the bottom of the band: here the Insights page's
 * "Overview" heading with the links that jump down the page.
 */
export const WithFooter: Story = {
  args: {
    title: 'Insights',
    description:
      'How closely answers stick to the sources, what people think of them, and what went wrong.',
    breadcrumbs: [{ label: 'Overview', href: '#overview' }, { label: 'Measure' }],
    details: undefined,
    actions: <Button variant="inverse">Export</Button>,
    footer: (
      <>
        <h2 className="text-lg font-extrabold text-white">Overview</h2>
        <nav aria-label="Sections on this page" className="flex gap-4 text-[13px] font-bold">
          <a href="#evaluation" className="text-brand-100 hover:text-white">
            Evaluation scores ↓
          </a>
          <a href="#feedback" className="text-brand-100 hover:text-white">
            User feedback ↓
          </a>
        </nav>
      </>
    ),
  },
}

/** A page about one thing: a longer line and a row of labelled facts under it. */
export const WithFacts: Story = {
  args: {
    title: 'Vendor contract review',
    description:
      'Reads a vendor contract before it is signed: agents check the documents and draft a review memo, and a buyer approves it.',
    breadcrumbs: [
      { label: 'Overview', href: '#overview' },
      { label: 'Workflows', href: '#workflows' },
      { label: 'Vendor contract review' },
    ],
    details: undefined,
    facts: [
      { label: 'Owner', value: 'Dana Whitfield' },
      { label: 'Version', value: 'v12 · Sep 26' },
      { label: 'Shape', value: '5 stages · 12 steps' },
    ],
    actions: (
      <>
        <Button variant="inverse">Edit workflow</Button>
        <Button variant="inverse-solid">Start a run</Button>
      </>
    ),
  },
}
