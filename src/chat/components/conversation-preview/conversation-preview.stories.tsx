import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { fn } from 'storybook/test'
import { ConversationPreview } from './conversation-preview'

/** Owns the title and the pin, as a history page would. */
function Kept(props: ComponentProps<typeof ConversationPreview>) {
  const [title, setTitle] = useState(props.title)
  const [pinned, setPinned] = useState(props.pinned)
  return (
    <ConversationPreview
      {...props}
      title={title}
      pinned={pinned}
      onTogglePin={() => {
        setPinned((on) => !on)
        props.onTogglePin()
      }}
      onRename={(next) => {
        setTitle(next)
        props.onRename(next)
      }}
    />
  )
}

const meta = {
  title: 'Chat/Components/Conversation preview',
  component: ConversationPreview,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[44rem] bg-panel-solid">
        <Story />
      </div>
    ),
  ],
  args: {
    title: 'Refund rules for large orders',
    tag: 'Chat',
    facts: ['6 messages', '2 sources', 'Updated today'],
    continueHref: '#refunds',
    pinned: false,
    onTogglePin: fn(),
    onRename: fn(),
    onDelete: fn(),
    onShare: fn(),
    onFollowup: fn(),
    lastAnswer: 'Refunds over $2,500 need two approvers from different teams.',
    sources: ['Refund policy', 'Approval matrix'],
    followups: ['Who can approve one today?', 'What if the order shipped in parts?'],
  },
  render: (args) => <Kept {...args} />,
  parameters: {
    docs: {
      description: {
        component:
          'A past chat beside a list of them: continue, pin, share, rename or delete it, read its last answer and sources, and carry on with a follow-up. Deleting asks first.',
      },
    },
  },
} satisfies Meta<typeof ConversationPreview>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Pinned: Story = { args: { pinned: true } }

/** On a narrow screen the preview takes the list's place and offers the way back. */
export const WithBack: Story = { args: { onBack: fn() } }

/** A chat with nothing to quote yet. */
export const TitleOnly: Story = {
  args: { tag: undefined, facts: [], lastAnswer: undefined, sources: [], followups: [] },
}
