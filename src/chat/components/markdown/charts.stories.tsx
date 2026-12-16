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
  mermaidBarAndLineChartSource,
  mermaidPieChartSource,
  pieChartSource,
  scatterChartSource,
  stackedAreaChartSource,
  stackedBarChartSource,
} from '../../fixtures/charts'
import { Markdown } from './markdown'

const fence = (lang: string, body: string) => `\`\`\`${lang}\n${body}\n\`\`\``

const meta = {
  title: 'Chat/Charts',
  component: Markdown,
  decorators: [(Story) => <div className="max-w-3xl">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component: `Every chart an answer can carry, as the reader sees it. Charts are plain fences in the answer's Markdown, so any model and any transport can send them — no UI protocol involved.

- **Heatmap, bars, lines, areas, pie and donut, scatter plot:** a \` \`\`\`chart \` fence holding one JSON object with a \`"type"\` — \`"heatmap"\`, \`"column"\` (with an optional \`line\`, or \`"horizontal": true\`), \`"line"\`, \`"area"\`, \`"pie"\` or \`"donut"\`, or \`"scatter"\` — drawn by \`ChartBlock\` with the library's own \`Heatmap\`, \`ColumnChart\`, \`BarList\`, \`LineChart\`, \`PieChart\` and \`ScatterChart\`: tooltips, arrow keys, a key for several series and a table view.
- **Mermaid XY charts:** a \` \`\`\`mermaid \` fence starting \`xychart-beta\` still draws, through \`MermaidBlock\`, as a plain picture with no tooltips or table. The chart fence is the better choice for a model to write.

Both draw only once their fence has closed and hold a fixed-size placeholder until then. Anything they can't draw — another Mermaid kind such as \`pie\`, another chart \`type\`, or a malformed fence — is shown as its source with one plain sentence. A chart fence with nothing to draw keeps its frame and says so.`,
      },
    },
  },
} satisfies Meta<typeof Markdown>

export default meta
type Story = StoryObj<typeof meta>

/** A ```chart fence: weekday by hour. */
export const Heatmap: Story = {
  args: {
    text: `Tickets arrive in a weekday-morning wave.

${fence('chart', heatmapChartSource)}

Tuesday from 10:00 to 12:00 is the busiest block of the week, and weekends stay under ten a block.`,
  },
}

/** A ```chart fence: one series of bars. */
export const BarChart: Story = {
  args: {
    text: `Closures have climbed for six weeks, with one dip in week three.

${fence('chart', barChartSource)}`,
  },
}

/** A ```chart fence: bars stacked by channel. */
export const StackedBarChart: Story = {
  args: {
    text: `Every channel grew over the six weeks.

${fence('chart', stackedBarChartSource)}

Chat and phone closures nearly doubled, while email rose by just over a third.`,
  },
}

/** A ```chart fence: two lines on one axis, and a target in green. */
export const LineChart: Story = {
  args: {
    text: `Replies are getting faster at both ends: the median and the slowest tenth have each halved since January, and the median has been under the four-hour target since April.

${fence('chart', lineChartSource)}`,
  },
}

/** A ```chart fence: bars, and a line over them on the same axis. */
export const BarAndLineChart: Story = {
  args: {
    text: `Weekly ingestion is uneven, so the three-week average is the line to watch.

${fence('chart', barAndLineChartSource)}`,
  },
}

/** A ```chart fence on its side: each value written beside its bar. */
export const HorizontalBarChart: Story = {
  args: {
    text: `Policies back more answers than any other source.

${fence('chart', horizontalBarChartSource)}`,
  },
}

/** A ```chart fence: one series, shaded under its line. */
export const AreaChart: Story = {
  args: {
    text: `Questions held steady through the week, then halved at the weekend.

${fence('chart', areaChartSource)}`,
  },
}

/** A ```chart fence: areas stacked by channel, the day's total at the top. */
export const StackedAreaChart: Story = {
  args: {
    text: `Chat carries over half the questions every day.

${fence('chart', stackedAreaChartSource)}`,
  },
}

/** A ```chart fence: one whole in parts, each with its share in the key. */
export const PieChart: Story = {
  args: {
    text: `Email is still the main channel, with four tickets in ten.

${fence('chart', pieChartSource)}`,
  },
}

/** A ```chart fence: a donut, the smallest parts folded into Other. */
export const DonutChart: Story = {
  args: {
    text: `Policies and runbooks back over half the answers.

${fence('chart', donutChartSource)}`,
  },
}

/** A ```chart fence: a point a team, two measures each. */
export const ScatterChart: Story = {
  args: {
    text: `The teams that reply fastest are the ones customers rate highest.

${fence('chart', scatterChartSource)}`,
  },
}

/** A ```chart fence: three series of points, each its own colour and shape. */
export const GroupedScatterChart: Story = {
  args: {
    text: `Bigger models write longer answers, and grade higher for it.

${fence('chart', groupedScatterChartSource)}`,
  },
}

/** A ```mermaid xychart still draws, as a plain picture. */
export const MermaidChart: Story = {
  name: 'Mermaid chart',
  args: {
    text: `The same weeks, as a Mermaid chart.

${fence('mermaid', mermaidBarAndLineChartSource)}`,
  },
}

/** The heatmap's fence is still open: a placeholder, then the chart once it closes. */
export const Streaming: Story = {
  args: {
    text: `Tickets arrive in a weekday-morning wave.

${fence('chart', heatmapChartSource).split('\n').slice(0, 9).join('\n')}`,
    streaming: true,
  },
}

/** A Mermaid kind this renderer can't draw: one sentence, then the source. */
export const CannotDraw: Story = {
  name: 'Cannot draw',
  args: {
    text: `Email is still the main channel.

${fence('mermaid', mermaidPieChartSource)}`,
  },
}
