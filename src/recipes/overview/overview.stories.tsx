import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent, within } from 'storybook/test'
import { DEFAULT_TENANT_ID, LIMITED_TENANT_ID } from '../../fixtures/platform/tenants'
import { AppShell } from '../app-shell'
import { PAGE_VIEWPORTS, PORTRAIT, TABLET } from '../story-viewports'

const meta = {
  title: 'Recipes/Overview',
  component: AppShell,
  parameters: { layout: 'fullscreen', viewport: PAGE_VIEWPORTS },
  args: { initialPath: `/t/${DEFAULT_TENANT_ID}/home` },
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>

/**
 * The landing page in the shell: the greeting with the "Ask Acme, or jump"
 * field, the section tabs with what waits in each, quick actions, Answer
 * quality, Sections, Needs you, and what you had open. Pick a tab, or press
 * 1–8, to narrow the page to one section.
 */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** Chat leads with the viewer's latest conversations, each ready to resume. */
export const Chat: Story = {
  args: { initialPanelOpen: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('tab', { name: 'Chat' }))
    await canvas.findByRole('region', { name: 'Your recent conversations' })
  },
}

/** Ingestion leads with document uploads and a preview of the ingestion data tables. */
export const Ingestion: Story = {
  args: { initialPanelOpen: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('tab', { name: /^Ingestion/ }))
    await canvas.findByRole('table', { name: 'Recent document uploads' })
  },
}

/** Chat Config: model and RAG settings, plus reusable prompt templates and assignments. */
export const ChatConfig: Story = {
  args: { initialPanelOpen: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('tab', { name: 'Config' }))
    await canvas.findByRole('table', { name: 'RAG chat configurations' })
  },
}

/** Manage workflow definitions and jump straight into their live runs. */
export const Workflows: Story = {
  args: { initialPanelOpen: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('tab', { name: /^Workflows/ }))
    await canvas.findByRole('table', { name: 'Overview workflows' })
  },
}

/** Three connected Evals tables: test cases, suites, and evaluation runs. */
export const Evals: Story = {
  args: { initialPanelOpen: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('tab', { name: /^Evals/ }))
    await canvas.findByRole('table', { name: 'Evaluation test cases' })
  },
}

/** At 1024 the Home panel slides over the page, closed, and the tabs tighten. */
export const Tablet: Story = {
  args: { initialPanelOpen: false },
  globals: TABLET,
}

export const Portrait: Story = {
  args: { initialPanelOpen: false },
  globals: PORTRAIT,
}

/**
 * A tenant with Chat only: Overview, Chat, and Audit and Admin (which every
 * tenant has). No Answer quality chart, and nothing from the other spaces.
 */
export const ChatOnlyTenant: Story = {
  args: { initialPath: `/t/${LIMITED_TENANT_ID}/home` },
}
