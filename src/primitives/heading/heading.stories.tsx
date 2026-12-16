import type { Meta, StoryObj } from '@storybook/react-vite'
import { Heading } from './heading'

const meta = {
  title: 'Primitives/Heading',
  component: Heading,
  tags: ['autodocs'],
  args: { children: 'Page title' },
} satisfies Meta<typeof Heading>
export default meta
type Story = StoryObj<typeof meta>

export const Page: Story = {}
export const Section: Story = { args: { level: 2, size: 'section', children: 'Section title' } }
export const ExtraExtraSmall: Story = {
  args: { level: 3, size: '2xs', children: 'Small heading' },
}
export const ExtraLarge: Story = {
  args: { level: 2, size: 'xl', children: 'Large heading' },
}

/** The intermediate type tokens fill gaps in Tailwind's standard scale. */
export const TypeScale: Story = {
  render: () => (
    <div>
      <p className="text-2xs">Extra-extra-small text</p>
      <p className="text-control">Control text</p>
      <p className="text-ui">UI text</p>
      <p className="text-control-compact">Compact control text</p>
      <p className="text-ui-compact">Compact UI text</p>
      <p className="text-body">Body text</p>
    </div>
  ),
}
