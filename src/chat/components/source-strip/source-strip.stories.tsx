import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { LibraryIcon } from '../../../primitives/icons'
import { sources } from '../../fixtures/chat'
import type { Source } from '../../engine/types'
import { SourceStrip } from './source-strip'

const MANY: Source[] = Array.from({ length: 14 }, (_, i) => ({
  id: i + 1,
  title: `Working paper ${i + 1}`,
  markdown: '',
  fileType: i % 3 ? 'PDF' : 'XLSX',
}))

const meta = {
  title: 'Chat/Components/SourceStrip',
  component: SourceStrip,
  tags: ['autodocs'],
  args: { sources, onCite: fn() },
  decorators: [(Story) => <div className="max-w-3xl">{Story()}</div>],
  parameters: {
    docs: {
      description: { component: 'The compact row of numbered source pills under an answer.' },
    },
  },
} satisfies Meta<typeof SourceStrip>

export default meta
type Story = StoryObj<typeof meta>

/** No label unless one is asked for: the strip is just the pills. */
export const Default: Story = {}

/** `label: {}`: the words "Citations:" above the pills, and nothing else. */
export const Labelled: Story = { args: { label: {} } }

export const Many: Story = { args: { sources: MANY } }

/** A single source still gets its numbered pill. */
export const Single: Story = { args: { sources: sources.slice(0, 1) } }

/** A long title is cut inside its pill so the row keeps one height. */
export const LongTitles: Story = {
  args: {
    sources: [
      {
        id: 1,
        title: 'Response policy for priority tickets, revised and approved by the leadership team',
        markdown: '',
        fileType: 'PDF',
      },
      {
        id: 2,
        title: 'Thirteen-week staffing plan including the monthly release support schedule',
        markdown: '',
        fileType: 'XLSX',
      },
    ],
  },
}

/** `label.text`: words of your own. Shown exactly as passed, so the punctuation is yours. */
export const CustomLabel: Story = { args: { label: { text: 'Sources:' } } }

/** `label.icon`: an icon of your own, drawn at the size you give it. */
export const CustomIcon: Story = {
  args: { label: { text: 'References', icon: <LibraryIcon width={14} height={14} /> } },
}

/** `label.icon: true`: the library's document icon, which scales with `size`. */
export const LabelWithIcon: Story = { args: { label: { icon: true } } }

/** `label.bold`: bold (700) instead of the default semibold (600). */
export const BoldLabel: Story = { args: { label: { bold: true } } }

/** `label.size`: `sm`, `md` (the default) and `lg`. The library icon, `icon: true`, scales with it. */
export const LabelSizes: Story = {
  render: (args) => (
    <div className="flex flex-col gap-5">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <SourceStrip
          key={size}
          {...args}
          sources={args.sources.slice(0, 2)}
          label={{ text: `Citations (${size}):`, size, icon: true }}
        />
      ))}
    </div>
  ),
}

/** Large and bold together, for a host whose chat is read at a distance. */
export const LargeBoldLabel: Story = { args: { label: { size: 'lg', bold: true, icon: true } } }
