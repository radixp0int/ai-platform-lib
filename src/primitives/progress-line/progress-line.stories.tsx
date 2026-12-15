import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProgressLine } from './progress-line'

const meta = {
  title: 'Primitives/ProgressLine',
  component: ProgressLine,
  tags: ['autodocs'],
  args: { label: 'Signing out' },
  parameters: {
    docs: {
      description: {
        component:
          'Something is under way and there is no telling how far along it is: a thin line with the orange light of the table’s loading lines. Name it, or leave `label` out where the host already says it is busy.',
      },
    },
  },
} satisfies Meta<typeof ProgressLine>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** As wide as what it belongs to: `className` sets the size and the track. */
export const FullWidth: Story = {
  args: { label: 'Uploading', className: 'h-0.5 w-full bg-tint/10' },
}

/** Decoration under words that already say it. */
export const Decorative: Story = {
  render: () => (
    <div aria-busy="true" className="flex w-50 flex-col gap-2 text-ui text-ink-soft">
      Refreshing the list
      <ProgressLine />
    </div>
  ),
}
