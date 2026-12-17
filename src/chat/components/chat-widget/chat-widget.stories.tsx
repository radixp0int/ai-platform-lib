import { useEffect, useMemo, useRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { HistoryIcon, SparkleIcon } from '../../../primitives/icons'
import {
  cannedTurns,
  personas,
  promptTemplates,
  recentChats,
  suggestions,
  typeaheadPool,
} from '../../fixtures/chat'
import { useSimulatedResponder, type NetworkCondition } from '../../fixtures/simulatedNetwork'
import { assistantAvatarFor } from '../assistant-avatar'
import { PersonaPanel } from '../persona-panel'
import { RecentChatsPanel } from '../recent-chats-panel'
import { createCannedResponder } from '../../engine/chatEngine'
import type { SidePanel } from '../../engine/types'
import { ChatWidget, type WidgetController, type WidgetPosition } from './chat-widget'
import { mountWidget } from './mount'
import widgetCss from './widget.css?inline'

const PROFILE = { name: 'Dana Whitfield', loginId: 'dwhitfield' }
const useProfile = () => PROFILE
const BRANDING = {
  appName: 'Acme',
  modelName: 'Acme',
  disclaimer: 'AI can make mistakes. Verify important details.',
}

const SIDE_PANELS: SidePanel[] = [
  {
    id: 'recent',
    label: 'Recent chats',
    icon: <HistoryIcon width={16} height={16} />,
    title: 'Recent chats',
    content: <RecentChatsPanel chats={recentChats} activeId="current" onSelect={() => {}} />,
  },
  {
    id: 'persona',
    label: 'Persona',
    icon: <SparkleIcon width={16} height={16} />,
    title: 'Persona selection',
    content: (
      <PersonaPanel
        personas={personas}
        personaId="guide"
        onPersonaChange={() => {}}
        templates={promptTemplates}
      />
    ),
  },
]

/**
 * Rendered straight into the page rather than through `mountWidget`'s shadow
 * root, so it picks up the toolbar's palette and mode like any other story.
 * The shadow-root path, the one a host site uses, is the "In a shadow root"
 * story.
 */
function Widget({
  position = 'bottom-right',
  sidePanels = SIDE_PANELS,
  starters = [],
  humanized = false,
}: {
  position?: WidgetPosition
  sidePanels?: SidePanel[]
  starters?: string[]
  humanized?: boolean
}) {
  const responder = useMemo(() => createCannedResponder(cannedTurns), [])
  const controller = useRef(null) as WidgetController
  return (
    <div className="relative h-dvh bg-canvas p-8">
      <p className="max-w-md text-ui-small text-ink-soft">
        The launcher sits in the corner. Open it, ask a question, expand the panel, or try the side
        rail’s tabs.
      </p>
      <ChatWidget
        responder={responder}
        branding={BRANDING}
        assistantAvatar={assistantAvatarFor({ humanized })}
        suggestions={suggestions}
        typeaheadPool={typeaheadPool}
        starters={starters}
        sidePanels={sidePanels}
        launcherLabel="Ask Acme"
        useProfile={useProfile}
        initialTheme="auto"
        position={position}
        zIndex={50}
        controller={controller}
      />
    </div>
  )
}

/**
 * A host page that mounts the widget the way an embedding site does: into a
 * shadow root, with the library's own stylesheet. It streams over the
 * WebSocket responder from a simulated server, so nothing leaves the page.
 */
function HostPage({ network }: { network: NetworkCondition }) {
  const responder = useSimulatedResponder(network)
  useEffect(() => {
    const handle = mountWidget(
      {
        responder,
        branding: BRANDING,
        suggestions,
        typeaheadPool,
        starters: [],
        sidePanels: [],
        launcherLabel: 'Ask Acme',
        useProfile,
      },
      { cssText: widgetCss },
    )
    return () => handle.destroy()
  }, [responder])
  return (
    <div className="min-h-dvh bg-canvas p-8">
      <h1 className="text-xl font-extrabold text-ink-strong">A page that embeds the widget</h1>
      <p className="mt-2 max-w-md text-ui-small text-ink-soft">
        The launcher in the corner lives in a shadow root: this page’s styles cannot reach it, and
        its styles cannot leak out.
      </p>
    </div>
  )
}

const meta = {
  title: 'Chat/Components/ChatWidget',
  component: ChatWidget,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The floating launcher plus the pop-in panel. Chat state lives here, and the panel is hidden with CSS rather than unmounted — the conversation and draft survive closing and reopening.',
      },
    },
  },
} satisfies Meta<typeof ChatWidget>

export default meta
type Story = StoryObj<typeof ChatWidget>

export const BottomRight: Story = { render: () => <Widget /> }

export const BottomLeft: Story = { render: () => <Widget position="bottom-left" /> }

/** With no side panels the rail is not drawn and the panel is chat alone. */
export const WithoutSidePanels: Story = { render: () => <Widget sidePanels={[]} /> }

/** Starters are short prompts offered in the empty panel, sized for its width. */
export const WithStarters: Story = {
  render: () => (
    <Widget starters={['What changed since Friday?', 'Which invoices are due this week?']} />
  ),
}

/** For a viewer who gets the humanized assistant: the marble bust, on the launcher and in the panel. */
export const Humanized: Story = { render: () => <Widget sidePanels={[]} humanized /> }

/**
 * Mounted with `mountWidget`. Open the launcher and ask about “support” to
 * see tool calls arrive over the wire.
 */
export const InAShadowRoot: Story = { render: () => <HostPage network="healthy" /> }

/** The widget on a site whose chat server is down: the failure stays inside the panel. */
export const ServerUnreachable: Story = { render: () => <HostPage network="offline" /> }
