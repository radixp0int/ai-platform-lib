import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../../../primitives/button'
import { ComposeIcon } from '../../../primitives/icons'
import { ThreadHeader } from './thread-header'

const meta = {
  title: 'Chat/Components/Thread header',
  component: ThreadHeader,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The slim band over a chat’s thread. Put it above `Conversation`, with the thread’s actions as `inverse` buttons.',
      },
    },
  },
  args: {
    title: 'Refund rules for large orders',
    meta: 'Started today at 09:14 · asking over 14 sources',
    actions: (
      <>
        <Button variant="inverse" size="sm" icon={<ComposeIcon width={14} height={14} />}>
          New chat
        </Button>
        <Button variant="inverse" size="sm">
          Share
        </Button>
      </>
    ),
  },
} satisfies Meta<typeof ThreadHeader>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Only a title. */
export const TitleOnly: Story = { args: { meta: undefined, actions: undefined } }

/** A long title truncates, and the actions stay. */
export const LongTitle: Story = {
  args: {
    title:
      'Which suppliers had a late shipment, a disputed invoice and an expired certificate in the same quarter',
  },
}
