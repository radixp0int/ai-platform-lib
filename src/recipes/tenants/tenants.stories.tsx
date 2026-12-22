import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent, within } from 'storybook/test'
import { AppShell } from '../app-shell'
import { TenantsPage } from './tenants-page'
import { PORTRAIT, SCREEN_VIEWPORTS, TABLET } from '../story-viewports'

// The page as the shell hosts it on `/tenants`, outside any one tenant.
// `/tenants?details` opens the strip and `/tenants?q=…` starts with a search.
const meta = {
  title: 'Recipes/Tenants',
  component: AppShell,
  args: { initialPath: '/tenants' },
  parameters: {
    layout: 'fullscreen',
    viewport: SCREEN_VIEWPORTS,
    docs: {
      description: {
        component:
          'The Finals 2.0 Tenants page inside the app shell: `PageBand` with Show details and its figures (Tenants, Seats in use, Plans, New in the last 90 days) and Import from CSV / Add a tenant, then the `DataGrid` of every organisation — plan and region under the name, Active on the tenant you are in and a dash on the rest, the primary contact, a seats bar that says "nearly full", and View details, Edit and a More actions menu on every row. Add a tenant opens a four-step `Wizard` (Organisation, Plan and access, Admin, Review) at `/tenants/new`.',
      },
    },
  },
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>

const next = async (canvas: ReturnType<typeof within>) =>
  userEvent.click(canvas.getByRole('button', { name: 'Next' }))

/** Fills the wizard's three steps, leaving Review in view. */
const fillTenant: Story['play'] = async ({ canvasElement }) => {
  const canvas = within(canvasElement)
  await userEvent.type(await canvas.findByLabelText('Tenant name'), 'Juniper Ridge Health')
  await userEvent.type(canvas.getByLabelText('Email domain'), 'juniperridge.example')
  await next(canvas)
  await userEvent.click(canvas.getByRole('radio', { name: /^Enterprise/ }))
  await userEvent.type(canvas.getByLabelText('Seats'), '200')
  await userEvent.click(canvas.getByRole('checkbox', { name: /^Workflows/ }))
  await userEvent.click(canvas.getByRole('checkbox', { name: /^Insights/ }))
  await next(canvas)
  await userEvent.type(canvas.getByLabelText('Full name'), 'Avery Cole')
  await userEvent.type(canvas.getByLabelText('Work email'), 'avery.cole@juniperridge.example')
  await next(canvas)
}

/** The page as the board draws it, sorted by name. */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** The figures: Tenants, Seats in use, Plans, New in the last 90 days. */
export const DetailsOpen: Story = { args: { initialPath: '/tenants?details' } }

/** 1024 wide: the Home panel starts shut, and Created drops out. */
export const Tablet: Story = {
  // Below 1200px the boards start with the Home panel shut, over the page.
  args: { initialPanelOpen: false },
  globals: TABLET,
}

/** 834 wide, dark: Primary contact drops out too. */
export const Portrait: Story = {
  args: { initialPanelOpen: false },
  globals: PORTRAIT,
}

/** Opens Crestview Builders' More actions: Switch, Copy tenant ID, Manage people, Delete. */
const openRowMenu: Story['play'] = async ({ canvasElement }) => {
  await userEvent.click(
    within(canvasElement).getByRole('button', { name: 'More actions for Crestview Builders' }),
  )
}

/** A row's More actions, open — the TenantsA2Menu board. */
export const RowMenuOpen: Story = { play: openRowMenu }

export const RowMenuOpenDark: Story = { globals: { mode: 'dark' }, play: openRowMenu }

/**
 * A platform with no tenants yet, shown as the page alone: the shell's
 * `/tenants` route always lists the demo's organisations.
 */
export const Empty: Story = {
  render: () => (
    <div className="min-h-dvh bg-canvas">
      <TenantsPage orgs={[]} />
    </div>
  ),
}

/** A search that finds nothing: the chip stays, with Clear all. */
export const NoMatch: Story = { args: { initialPath: '/tenants?q=nobody-here' } }

const wizard = { initialPath: '/tenants/new' }

/** `/tenants/new`, what Add a tenant opens: the first of four steps. */
export const AddTenant: Story = { args: wizard }

export const AddTenantDark: Story = { args: wizard, globals: { mode: 'dark' } }

/** Next on an empty step: each field says what it needs. */
export const AddTenantErrors: Story = {
  args: wizard,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('button', { name: 'Next' }))
  },
}

/** Every step filled, on Review. */
export const AddTenantReview: Story = { args: wizard, play: fillTenant }

export const AddTenantTablet: Story = {
  args: { ...wizard, initialPanelOpen: false },
  globals: TABLET,
}
