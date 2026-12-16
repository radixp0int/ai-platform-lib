import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  areaChartSource,
  barAndLineChartSource,
  barChartSource,
  donutChartSource,
  groupedScatterChartSource,
  heatmapChartSource,
  horizontalBarChartSource,
  lineChartSource,
  percentLineChartSource,
  pieChartSource,
  scatterChartSource,
  stackedAreaChartSource,
  stackedBarChartSource,
} from '../../chat/fixtures/charts'
import { ChartBlock } from './chart-block'

const meta = {
  title: 'Components/ChartBlock',
  component: ChartBlock,
  tags: ['autodocs'],
  args: { code: heatmapChartSource, streaming: false },
  decorators: [(Story) => <div className="max-w-3xl">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component: `A \` \`\`\`chart \` fence: one JSON object with a \`type\`, drawn by the library’s own charts in the diagram block’s frame. Table and Source swap the chart for its numbers or the JSON, and a download button beside copy saves the chart as a PNG (named for its title, at twice its size, in the current theme). The host controls it: \`download\` (\`false\` for none, or a file name), \`onDownload\` (the picture before it is saved; return \`false\` to keep the file), \`onDownloadError\`, \`downloadScale\`, \`downloadBackground\` and \`downloadExclude\`, with its words in \`labels.download\`, \`downloaded\` and \`downloadFailed\`.

- **\`"heatmap"\`** — \`rows\`, \`columns\`, \`values[row][column]\` (\`null\` for a missing cell), optional \`domain\`. Drawn by \`Heatmap\`.
- **\`"column"\`** (or \`"bar"\`) — \`labels\`, then \`values\` (named by \`name\`) for one series or \`series: [{ name, values }]\` for up to six, which stack, each in the next series colour. Bars start at zero, so no value may be below it. \`line: { name, values, color? }\` draws a line over the bars on the same axis. \`"horizontal": true\` lays one series on its side, each value written beside its bar (drawn by \`BarList\`). Otherwise drawn by \`ColumnChart\`.
- **\`"line"\`** — \`labels\`, then \`values\` or up to three \`series\`, told apart by their dash. Optional \`domain: [min, max]\` narrows the y axis; every value must fall inside it. A series can take \`"color": "green"\` (a target) or \`"red"\` (a limit), drawn in the theme's success or danger colour. Drawn by \`LineChart\`.

- **\`"area"\`** — like \`"line"\`: \`values\` for one series, shaded under its line, or up to six \`series\`, which stack, each in the next series colour, with the total in the read-out. Areas fill down to zero, so no value may be below it. Drawn by \`LineChart\`.
- **\`"pie"\`** (or \`"donut"\`, a ring with the total in the middle) — \`labels\` and \`values\`: one whole in parts, none below zero, no label twice. Past six parts the smallest fold into Other. Drawn by \`PieChart\`.
- **\`"scatter"\`** — \`points: [{ x, y, label? }]\` for one series, or up to three \`series: [{ name, points }]\`, each in its own colour and shape. \`x\` and \`y\` may each take a \`title\` and a \`unit\`. Drawn by \`ScatterChart\`.

Each takes an optional \`title\`, centred over the chart (\`titleAlign\` sets \`start\` or \`end\`). The heatmap, bars, lines and areas, like the scatter plot, may name their axes: \`x\` and \`y\`, each \`{ "title": "…" }\`, with the x title centred under the labels and the y title up the left side, reading bottom to top. A list of bars on its side has no axes to name. All but the scatter plot take a \`unit\` (\`"%"\` sits against the number; any other unit follows it). While \`streaming\` the block holds a fixed-size placeholder, and only reports an error once the fence has closed. Source that would draw a misleading chart — a row shorter than the labels, a value that isn’t a number, a line outside its domain — is shown as source instead. Source with nothing to draw — no labels, no points, a pie of zeros, a heatmap with no values — keeps its frame and says so (\`labels.empty\`), in the chart's place and the table's.`,
      },
    },
  },
} satisfies Meta<typeof ChartBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Heatmap: Story = {}

/** One series: `values`, in the accent. */
export const BarChart: Story = {
  args: { code: barChartSource },
}

/** Three series stack, the first at the foot, each in the next series colour. */
export const StackedBarChart: Story = {
  args: { code: stackedBarChartSource },
}

/** Bars and a line over them on the same axis, named in the key. */
export const BarAndLineChart: Story = {
  args: { code: barAndLineChartSource },
}

/** `"horizontal": true`: bars on their side, each value written beside its bar. */
export const HorizontalBarChart: Story = {
  args: { code: horizontalBarChartSource },
}

/** Three lines — solid, dashed and a dotted target in green — with a key above. */
export const LineChart: Story = {
  args: { code: lineChartSource },
}

/** A share on an axis narrowed by `domain`, so a few points' change shows. */
export const PercentLine: Story = {
  args: { code: percentLineChartSource },
}

/** One series of areas: a line, shaded under. */
export const AreaChart: Story = {
  args: { code: areaChartSource },
}

/** Three areas stack, the first at the foot, each in the next series colour. */
export const StackedAreaChart: Story = {
  args: { code: stackedAreaChartSource },
}

/** One whole in parts, the largest first, each with its share in the key. */
export const PieChart: Story = {
  args: { code: pieChartSource },
}

/** `"type": "donut"`: eight parts, the smallest three folded into Other. */
export const DonutChart: Story = {
  args: { code: donutChartSource },
}

/** A point a team, each named in its tooltip with both values. */
export const ScatterChart: Story = {
  args: { code: scatterChartSource },
}

/** Three series of points, each its own colour and shape. */
export const GroupedScatterChart: Story = {
  args: { code: groupedScatterChartSource },
}

/**
 * The title is centred over the chart by default. `titleAlign` sets it to `start`
 * or `end` instead; the table view’s caption stays where it is.
 */
export const TitleAtTheStart: Story = {
  args: { code: scatterChartSource, titleAlign: 'start' },
}

/**
 * `download={false}` leaves the PNG button out; a string names the file. The
 * button's own words are `labels.download`, `downloaded` and `downloadFailed`.
 */
export const WithoutDownload: Story = {
  args: { code: barChartSource, download: false },
}

/**
 * `onDownload` gets the picture before it is saved, with the file's name and
 * the element drawn; returning `false` keeps the browser from saving it, so
 * the host can upload it or show it first. `onDownloadError`, `downloadScale`,
 * `downloadBackground` and `downloadExclude` complete the set.
 */
export const HostTakesThePicture: Story = {
  args: { code: barChartSource },
  render: function HostTakesThePicture(args) {
    const [taken, setTaken] = useState<string>()
    return (
      <div className="flex flex-col gap-2">
        <ChartBlock
          {...args}
          downloadScale={1}
          onDownload={(file, { fileName }) => {
            setTaken(`${fileName}, ${Math.max(1, Math.round(file.size / 1024))} KB, not saved`)
            return false
          }}
        />
        <p role="status" className="text-xs text-ink-soft">
          {taken ?? 'Nothing taken yet.'}
        </p>
      </div>
    )
  },
}

/** A fence with nothing to draw — no labels, no points, a pie of zeros — keeps its frame and says so. */
export const Empty: Story = {
  args: {
    code: `{
  "type": "column",
  "title": "Tickets closed per week",
  "labels": [],
  "values": [],
  "unit": "tickets"
}`,
  },
}

/** The fence is still open: half a JSON object, nothing drawn yet. */
export const Streaming: Story = {
  args: { code: heatmapChartSource.split('\n').slice(0, 8).join('\n'), streaming: true },
}

/** A row is a value short, so the cells after it would shift: shown as source. */
export const Invalid: Story = {
  args: {
    code: heatmapChartSource.replace('[2, 1, 1, 3, 15, 37, 30, 24, 22, 8, 6, 3]', '[2, 1, 1, 3]'),
  },
}

/** Four lines: one more than three dashes can tell apart. */
export const Crowded: Story = {
  args: {
    code: `{
  "type": "line",
  "title": "Tickets by region",
  "labels": ["Jan", "Feb", "Mar"],
  "series": [
    { "name": "North", "values": [12, 14, 13] },
    { "name": "South", "values": [9, 11, 15] },
    { "name": "East", "values": [7, 8, 8] },
    { "name": "West", "values": [10, 9, 12] }
  ]
}`,
  },
}

/** A `type` this block can't draw yet. */
export const Unsupported: Story = {
  args: {
    code: `{
  "type": "radar",
  "title": "Answer quality by team",
  "labels": ["Grounded", "Relevant", "Complete"],
  "values": [92, 86, 78]
}`,
  },
}
