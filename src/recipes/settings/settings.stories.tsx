import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { DEFAULT_TENANT_ID } from '../../fixtures/platform/tenants'
import { DEMO_USER } from '../../fixtures/platform/user'
import { AppShell } from '../app-shell/app-shell'
import { PORTRAIT, SCREEN_VIEWPORTS, TABLET } from '../story-viewports'

/** The account button's name holds the viewer's name. */
const ACCOUNT = new RegExp(DEMO_USER.name)

/** Opens Settings from the rail's Settings item, on Profile and look. */
async function fromRail({ canvasElement }: { canvasElement: HTMLElement }) {
  const page = within(canvasElement.ownerDocument.body)
  await userEvent.click(await page.findByRole('button', { name: 'Settings' }))
  await page.findByRole('dialog', { name: 'Settings' })
}

/** Opens Settings from the account menu's Feature toggles, on Answer features. */
async function fromAccountMenu({ canvasElement }: { canvasElement: HTMLElement }) {
  const page = within(canvasElement.ownerDocument.body)
  await userEvent.click(await page.findByRole('button', { name: ACCOUNT }))
  await userEvent.click(await page.findByRole('menuitem', { name: /Feature toggles/ }))
  await page.findByRole('dialog', { name: 'Settings' })
}

/** The Answer features pane with every word replaced: titles, switches, preview, buttons. */
async function rewordedFeatures({ canvasElement }: { canvasElement: HTMLElement }) {
  const page = within(canvasElement.ownerDocument.body)
  await userEvent.click(await page.findByRole('button', { name: ACCOUNT }))
  await userEvent.click(await page.findByRole('menuitem', { name: /Feature toggles/ }))
  await page.findByRole('dialog', { name: 'Preferencias' })
  await expect(await page.findByText('Finding your place')).toBeInTheDocument()
  await expect(page.getByText('Chat map')).toBeInTheDocument()
  await expect(page.getByText('Vista previa')).toBeInTheDocument()
  await expect(page.getByText('Pensó 4 s')).toBeInTheDocument()
  await expect(page.getByRole('button', { name: 'Restablecer' })).toBeInTheDocument()
  await expect(page.getByRole('button', { name: 'Listo' })).toBeInTheDocument()
}

/** Open the avatar menu's User settings, then select Conversation export. */
async function fromChat({ canvasElement }: { canvasElement: HTMLElement }) {
  const page = within(canvasElement.ownerDocument.body)
  await userEvent.click(await page.findByRole('button', { name: ACCOUNT }))
  await userEvent.click(await page.findByRole('menuitem', { name: /User settings/ }))
  await userEvent.click(await page.findByRole('tab', { name: 'Conversation export' }))
}

/**
 * The rail’s Settings button and the avatar’s User settings open Profile and look.
 * In Chat the avatar also offers Feature toggles, which opens Answer features.
 * Chat and Chat history also show the export options allowed by the tenant.
 */
const meta = {
  title: 'Recipes/Settings',
  component: AppShell,
  parameters: { layout: 'fullscreen', viewport: SCREEN_VIEWPORTS },
  args: { initialPath: `/t/${DEFAULT_TENANT_ID}/chat` },
  play: fromRail,
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Answer features, opened from the account menu. */
export const Features: Story = { play: fromAccountMenu }

/**
 * `settingsCopy` rewords the dialog: its sections and buttons, every switch and
 * group, the preview answer and the map style. A field left out keeps the English.
 */
export const Reworded: Story = {
  args: {
    settingsCopy: {
      title: 'Preferencias',
      featuresLabel: 'Respuestas',
      featuresDescription: 'Elige qué muestra una respuesta.',
      resetFeatures: 'Restablecer',
      doneLabel: 'Listo',
      status: 'Guardado',
      mapStyleDescription: 'Dónde va el mapa.',
      previewTitle: 'Vista previa',
      catalogue: {
        groups: { long: { title: 'Finding your place', description: 'For chats that run long.' } },
        features: {
          map: { label: 'Chat map', hint: 'Jump back to an earlier question.' },
          suggestions: { label: 'Ideas', hint: 'Ideas for what to ask.' },
        },
      },
      preview: { reasoning: 'Pensó 4 s', tool: 'leer_registro' },
      mapStyles: { outline: { label: 'Side list' } },
    },
  },
  play: rewordedFeatures,
}

/** Conversation export, opened from the avatar in Chat. */
export const FromChat: Story = { play: fromChat }

/** On Home: no Answer features, from the rail or the account menu. */
export const AwayFromChat: Story = { args: { initialPath: `/t/${DEFAULT_TENANT_ID}/home` } }

export const Dark: Story = { globals: { mode: 'dark' } }

export const FeaturesDark: Story = { play: fromAccountMenu, globals: { mode: 'dark' } }

/** Below 1000px the feature preview drops under the switches. */
export const Tablet: Story = { args: { initialPanelOpen: false }, globals: TABLET }

/** Below 900px the sections become tabs on top. */
export const Portrait: Story = { args: { initialPanelOpen: false }, globals: PORTRAIT }
