import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Textarea } from './textarea'

const meta = {
  title: 'Primitives/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  args: {
    'aria-label': 'Instructions',
    placeholder: 'Describe how this assistant should respond…',
    className: 'w-96',
  },
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/** `readOnly` keeps the text selectable and in the tab order; `disabled` does neither. */
export const ReadOnly: Story = { args: { readOnly: true, defaultValue: 'Read-only notes' } }

export const Disabled: Story = { args: { disabled: true, defaultValue: 'Disabled notes' } }

export const Invalid: Story = {
  args: { 'aria-invalid': true, rows: 2, defaultValue: 'Invalid instructions' },
}

/**
 * A native textarea ignores `pattern`; this one does not. A value that does not match marks
 * it invalid once the person leaves it, and a `Wizard` will not move on from a step while it
 * is unmet. An empty value always passes. On its own it only marks itself; in a `Field` the
 * field says `title` as the error.
 */
export const Pattern: Story = {
  args: {
    'aria-label': 'Tags',
    pattern: '[a-z]+( [a-z]+)*',
    title: 'Use lower-case words, one space apart.',
    rows: 2,
    defaultValue: 'Not lower case',
  },
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByLabelText('Tags')
    await userEvent.click(area)
    await userEvent.tab()
    await expect(area).toHaveAttribute('aria-invalid', 'true')
  },
}
