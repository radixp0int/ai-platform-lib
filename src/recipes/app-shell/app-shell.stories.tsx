import type { Meta, StoryObj } from '@storybook/react-vite'
import { DEFAULT_TENANT_ID } from '../../fixtures/platform/tenants'
import { AppShell } from './app-shell'
import { PAGE_VIEWPORTS, PORTRAIT } from '../story-viewports'

const meta = {
  title: 'Recipes/App shell',
  component: AppShell,
  parameters: { layout: 'fullscreen', viewport: PAGE_VIEWPORTS },
  args: { initialPath: `/t/${DEFAULT_TENANT_ID}/home`, initialPanelOpen: false },
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>

/** Search opens with ⌘K / Ctrl+K. The favorites menu saves up to two pages per tenant;
 * notifications offer paging, read state, and the full notifications page. */
export const TopBarFeatures: Story = {}
export const Dark: Story = { globals: { mode: 'dark' } }
export const Portrait: Story = { globals: PORTRAIT }
export const Notifications: Story = {
  args: { initialPath: `/t/${DEFAULT_TENANT_ID}/notifications` },
}
