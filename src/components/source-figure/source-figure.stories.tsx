import type { Meta, StoryObj } from '@storybook/react-vite'
import { heatmapChartSource, ticketHeatmap } from '../../chat/fixtures/charts'
import { Heatmap } from '../heatmap'
import { SourceFigure } from './source-figure'

const drawing = (
  <div className="p-4">
    <Heatmap
      label="Tickets opened by weekday and hour"
      rows={ticketHeatmap.rows}
      columns={ticketHeatmap.columns}
      values={ticketHeatmap.values}
      unit="tickets"
    />
  </div>
)

const meta = {
  title: 'Components/SourceFigure',
  component: SourceFigure,
  tags: ['autodocs'],
  args: {
    label: 'Heatmap',
    source: heatmapChartSource,
    status: 'drawn',
    children: drawing,
    labels: { drawn: 'Chart', showDrawn: 'Show chart', drawing: 'Drawing chart…' },
  },
  decorators: [(Story) => <div className="max-w-3xl">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'The figure a block drawn from source sits in — `MermaidBlock` and `ChartBlock` both use it, and a host can put its own fence in one. `pending` is a fixed-size placeholder with no controls, so nothing moves while the source arrives. `drawn` shows the drawing, a button for each of `views`, one for the source, and a copy button. `download` adds a button beside copy that saves the drawing as a PNG; `onDownload`, `onDownloadError`, `downloadScale`, `downloadBackground` and `downloadExclude` let the host take the picture and change how it is made. `failed` shows one plain sentence, then the source.',
      },
    },
  },
} satisfies Meta<typeof SourceFigure>

export default meta
type Story = StoryObj<typeof meta>

export const Drawn: Story = {}

/** Another way to read the same figure, behind a button beside Source. */
export const WithViews: Story = {
  args: {
    views: [
      {
        id: 'numbers',
        label: 'Numbers',
        showLabel: 'Show the numbers',
        render: () => (
          <p className="p-4 text-sm text-ink">
            The busiest block is Tuesday 10:00, with 37 tickets.
          </p>
        ),
      },
    ],
  },
}

/**
 * `download` is the file's name: it turns on a button beside copy that saves
 * what is on screen as a PNG, in the current theme and on the figure's own
 * surface. The button waits while Source or a view is showing.
 */
export const Downloadable: Story = {
  args: { download: 'Tickets opened by weekday and hour' },
}

export const Pending: Story = { args: { status: 'pending', children: undefined } }

/** The work so far, faint behind the message. */
export const PendingWithBackdrop: Story = {
  args: {
    status: 'pending',
    children: undefined,
    backdrop: <div className="absolute inset-0 p-5 opacity-45 blur-[5px]">{drawing}</div>,
  },
}

export const Failed: Story = {
  args: {
    status: 'failed',
    children: undefined,
    note: 'This chart has an error, so here is its source.',
  },
}
