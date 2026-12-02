import type { Meta, StoryObj } from '@storybook/react-vite'
import { WorkflowIcon } from '../../../primitives/icons'
import { ResumeList } from './resume-list'

const meta = {
  title: 'Chat/Components/Resume list',
  component: ResumeList,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[36rem] p-6">
        <Story />
      </div>
    ),
  ],
  args: {
    items: [
      {
        id: 'refunds',
        title: 'Refund rules for large orders',
        sub: 'A draft reply is ready',
        href: '#refunds',
        when: '09:14',
      },
      {
        id: 'shipping',
        title: 'Late shipments this week',
        sub: 'Insights',
        href: '#shipping',
        when: 'Yesterday',
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          'The latest chats, offered under the greeting of an empty chat. Each row is a link.',
      },
    },
  },
} satisfies Meta<typeof ResumeList>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The host's own heading and glyph. */
export const OwnGlyph: Story = {
  args: {
    heading: 'Waiting for you',
    icon: () => <WorkflowIcon width={22} height={22} />,
  },
}

/** Titles alone. */
export const TitlesOnly: Story = {
  args: {
    items: [
      { id: 'a', title: 'Warranty on bulk orders', href: '#a' },
      { id: 'b', title: 'Invoice disputes in October', href: '#b' },
    ],
  },
}

/**
 * `fit`: in a column with only so much room, the rows that fit whole and no
 * more. Drag the box’s corner to give it more or less.
 */
export const Fit: Story = {
  args: {
    fit: true,
    items: [
      {
        id: 'refunds',
        title: 'Refund rules for large orders',
        sub: 'Draft ready',
        href: '#refunds',
      },
      { id: 'shipping', title: 'Late shipments this week', sub: 'Insights', href: '#shipping' },
      { id: 'warranty', title: 'Warranty on bulk orders', sub: 'Chat', href: '#warranty' },
      { id: 'invoices', title: 'Invoice disputes in October', sub: 'Audit', href: '#invoices' },
    ],
  },
  decorators: [
    (Story) => (
      <div data-testid="room" className="flex h-44 resize-y flex-col overflow-hidden">
        <Story />
      </div>
    ),
  ],
}
