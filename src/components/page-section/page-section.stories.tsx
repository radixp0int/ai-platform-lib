import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../../primitives/button'
import { DownloadIcon, ThumbUpIcon } from '../../primitives/icons'
import { PageSection } from './page-section'

const meta = {
  title: 'Components/Page section',
  component: PageSection,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'A titled stretch of a long page. Give each an `id` so tile footers and jump links can scroll to it, and set `banded` on every other one.',
      },
    },
  },
  args: {
    id: 'feedback',
    title: 'User feedback',
    description: 'What people thought of the answers',
    icon: <ThumbUpIcon width={18} height={18} />,
    children: <p className="text-sm text-ink">The section’s cards go here.</p>,
  },
} satisfies Meta<typeof PageSection>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Actions at the end of the heading. */
export const WithActions: Story = {
  args: {
    actions: (
      <Button variant="secondary" icon={<DownloadIcon width={14} height={14} />}>
        Export
      </Button>
    ),
  },
}

/** Tinted, with a hairline above and below. */
export const Banded: Story = { args: { banded: true, icon: undefined } }
