import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { CopyMenuButton } from './copy-menu-button'

const meta = {
  title: 'Primitives/CopyMenuButton',
  component: CopyMenuButton,
  tags: ['autodocs'],
  args: {
    choices: [
      { label: 'Copy ID', text: 'tnt_8f42c19b' },
      { label: 'Copy link', text: 'https://example.com/tenants/tnt_8f42c19b' },
    ],
    onCopied: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'A copy button for when there is more than one thing to copy. It opens a menu of the choices and confirms the same way `CopyButton` does. With one thing to copy, use `CopyButton`.',
      },
    },
  },
} satisfies Meta<typeof CopyMenuButton>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const WithHints: Story = {
  args: {
    label: 'Copy tenant',
    menuWidth: 260,
    choices: [
      { label: 'Copy ID', hint: 'For a support ticket', text: 'tnt_8f42c19b' },
      {
        label: 'Copy link',
        hint: 'Opens the tenant page',
        text: 'https://example.com/tenants/tnt_8f42c19b',
      },
    ],
  },
}

/** `menuAlign="above"` for a button near the foot of the screen, as under a chat answer. */
export const MenuAbove: Story = {
  args: { menuAlign: 'above' },
  decorators: [(Story) => <div className="pt-32">{Story()}</div>],
}
