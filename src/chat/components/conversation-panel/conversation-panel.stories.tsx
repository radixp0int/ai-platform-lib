import type { Meta, StoryObj } from '@storybook/react-vite'
import { ConversationPanel } from './conversation-panel'
import type { ConversationPanelSection } from './types'

const SECTIONS: ConversationPanelSection[] = [
  {
    label: 'Pinned',
    items: [
      { id: 'refunds', title: 'Refund rules for large orders', sub: 'Chat', href: '#refunds' },
    ],
  },
  {
    label: 'Today',
    items: [
      { id: 'shipping', title: 'Late shipments this week', sub: 'Insights', href: '#shipping' },
      {
        id: 'supplier',
        title: 'Onboard Harbor Street Supply',
        sub: 'Workflows',
        href: '#supplier',
      },
    ],
  },
  {
    label: 'Yesterday',
    items: [{ id: 'warranty', title: 'Warranty on bulk orders', sub: 'Chat', href: '#warranty' }],
  },
]

const meta = {
  title: 'Chat/Components/Conversation panel',
  component: ConversationPanel,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-65 border-r border-line bg-panel-solid p-3">
        <Story />
      </div>
    ),
  ],
  args: {
    sections: SECTIONS,
    history: { href: '#history', sub: '24 conversations' },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A chat app’s side panel: search by title, a row to the history, and chats in the host’s groups. Hand it to `InSideMenu` to place it in the platform’s side menu.',
      },
    },
  },
} satisfies Meta<typeof ConversationPanel>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The open chat is marked. */
export const CurrentChat: Story = { args: { currentId: 'shipping' } }

/** A chat just started, listed before it is saved. */
export const FreshChat: Story = {
  args: { fresh: { section: 'Today', title: 'How do returns work?', sub: 'Answering…' } },
}

/** Without a history row. */
export const NoHistory: Story = { args: { history: undefined } }
