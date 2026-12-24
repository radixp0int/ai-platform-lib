import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { suggestions } from '../../fixtures/chat'
import { SuggestedQuestions } from './suggested-questions'
import { SuggestionsMenu } from './suggestions-menu'

const meta = {
  title: 'Chat/Components/Suggestions',
  component: SuggestionsMenu,
  tags: ['autodocs'],
  args: {
    suggestions,
    onSelect: fn(),
    onQueue: fn(),
    typeahead: true,
    onTypeaheadChange: fn(),
    compact: false,
    placement: 'down',
  },
  render: function MenuStory(args) {
    const [typeahead, setTypeahead] = useState(args.typeahead)
    return <SuggestionsMenu {...args} typeahead={typeahead} onTypeaheadChange={setTypeahead} />
  },
  decorators: [(Story) => <div className="min-h-96">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'Today’s suggested questions. `SuggestionsMenu` is the composer’s sparkle drop-up — picking fills the draft, never sends; the footer switches suggest-as-you-type. `SuggestedQuestions` is the empty state’s rows, where a pick asks straight away.',
      },
    },
  },
} satisfies Meta<typeof SuggestionsMenu>

export default meta
type Story = StoryObj<typeof meta>

/** Open the sparkle trigger. */
export const Menu: Story = {}

export const MenuCompact: Story = { args: { compact: true } }

/** Without `onQueue`, rows offer no queue button. */
export const MenuWithoutQueue: Story = { args: { onQueue: undefined } }

/** The empty state's rows: the question, why it is suggested, and an arrow. */
export const EmptyStateRows: Story = {
  render: () => (
    <div className="max-w-3xl">
      <SuggestedQuestions suggestions={suggestions} onSelect={fn()} />
    </div>
  ),
}

/** The row the assistant is typing into the composer, in the brand colour. */
export const EmptyStateActiveRow: Story = {
  render: () => (
    <div className="max-w-3xl">
      <SuggestedQuestions suggestions={suggestions} onSelect={fn()} activeIndex={1} />
    </div>
  ),
}

/** Narrow: smaller rows, and the reasons give way to the questions. */
export const EmptyStateCompact: Story = {
  render: () => (
    <div className="max-w-sm">
      <SuggestedQuestions suggestions={suggestions} onSelect={fn()} compact limit={3} />
    </div>
  ),
}

const labels = {
  heading: 'Popular right now',
  menuName: 'Popular questions',
  menuHint: 'What people in your team ask most',
  menuEmpty: 'Nothing popular yet.',
}

/**
 * `labels`: one `heading` for the empty page's list, the menu and suggest-as-you-type, then the
 * menu's accessible name, its line under the heading and its empty state.
 */
export const MenuCustomWording: Story = { args: { labels } }

export const EmptyStateCustomHeading: Story = {
  render: () => (
    <div className="max-w-3xl">
      <SuggestedQuestions suggestions={suggestions} onSelect={fn()} labels={labels} />
    </div>
  ),
}
