import type { Meta, StoryObj } from '@storybook/react-vite'
import { Toaster } from '../../../primitives/toast'
import { barChartSource } from '../../fixtures/charts'
import { ConversationExport } from './conversation-export'
import { EXPORT_FORMATS } from './transcript'

const meta = {
  title: 'Chat/Components/Conversation export',
  component: ConversationExport,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="flex justify-end p-4">
        <Story />
        <Toaster />
      </div>
    ),
  ],
  args: {
    title: 'Support volume',
    conversationId: 'support-47',
    formats: EXPORT_FORMATS,
    messages: [
      { id: 1, role: 'user', content: 'How many tickets did we close?' },
      {
        id: 2,
        role: 'assistant',
        content: [
          'We closed 146 tickets in week six [1].',
          '',
          '```chart',
          barChartSource,
          '```',
        ].join('\n'),
        sources: [{ id: 1, title: 'Support report', markdown: 'Weekly ticket totals' }],
      },
    ],
  },
} satisfies Meta<typeof ConversationExport>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const CopyOnly: Story = { args: { formats: ['copy'] } }
export const AnswerInProgress: Story = { args: { busy: true } }
