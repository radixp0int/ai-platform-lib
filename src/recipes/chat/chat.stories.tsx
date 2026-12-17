import { useState } from 'react'
import type { Responder } from '../../chat/engine/chatEngine'
import { EXPORT_FORMATS } from '../../chat/components/conversation-export'
import type { ConversationExportPolicy } from '../../chat/components/conversation-export'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { DEFAULT_TENANT_ID, LIMITED_TENANT_ID } from '../../fixtures/platform/tenants'
import { SYNC_QUESTION } from '../../fixtures/platform/conversations'
import { AppShell, type SpacePageProps } from '../app-shell/app-shell'
import { ChatSpace } from './chat-space'
import { PORTRAIT, SCREEN_VIEWPORTS, TABLET } from '../story-viewports'

const base = `/t/${DEFAULT_TENANT_ID}`

/**
 * The Finals 2.0 chat page inside the platform shell. Before the first
 * message: the greeting band with the composer lifted over it, today's
 * suggestions and the chats to pick back up. Then the thread under a slim band,
 * follow-ups on the circle rail, and the AI notice docked over the composer.
 * The Chat panel lists the chats by day, with search and New chat.
 */
const meta = {
  title: 'Recipes/Chat',
  component: AppShell,
  parameters: { layout: 'fullscreen', viewport: SCREEN_VIEWPORTS },
  args: { initialPath: `${base}/chat` },
} satisfies Meta<typeof AppShell>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** At 1024 the Chat panel starts closed and slides over the page when opened. */
export const Tablet: Story = { args: { initialPanelOpen: false }, globals: TABLET }

export const Portrait: Story = { args: { initialPanelOpen: false }, globals: PORTRAIT }

/** A past chat opened from the panel or "Pick up where you left off": its thread, a draft quoted, follow-ups on the rail. */
export const Conversation: Story = { args: { initialPath: `${base}/chat/c/failed-syncs` } }

// The demo keeps admin changes in this story's session. A host would load
// policy from the tenant and provide a save callback only for its admins.
function ExportAdminDemo({ custom = false }: { custom?: boolean }) {
  const [policies, setPolicies] = useState<Record<string, ConversationExportPolicy>>({
    [DEFAULT_TENANT_ID]: { enabled: true, formats: EXPORT_FORMATS },
  })
  return (
    <AppShell
      initialPath={`${base}/chat/c/failed-syncs`}
      conversationExports={(id) => ({
        wording: custom
          ? { copy: { label: 'Copy chat', hint: 'Copy messages and sources.' } }
          : undefined,
        policy: policies[id] ?? { enabled: false, formats: [] },
        onChange: (policy) => setPolicies((current) => ({ ...current, [id]: policy })),
      })}
    />
  )
}

/** Compare Copy chat in the export menu and both settings panels. */
export const ExportWording: Story = { render: () => <ExportAdminDemo custom /> }

/** Open Settings and choose Export permissions. Turn off the menu or choose any subset of formats. */
export const ExportAdmin: Story = { render: () => <ExportAdminDemo /> }

/** A tenant that allows printing and copying, without diagnostics. */
export const ExportLimited: Story = {
  args: { initialPath: `/t/${LIMITED_TENANT_ID}/chat/c/failed-syncs` },
}

/** Export and its user preferences disappear together. */
export const ExportDisabled: Story = {
  args: { initialPath: '/t/harbor-street/chat/c/failed-syncs' },
}

export const ConversationDark: Story = {
  args: { initialPath: `${base}/chat/c/failed-syncs` },
  globals: { mode: 'dark' },
}

/** A question asked on arrival — a follow-up picked on the History page — as it streams. */
export const Answering: Story = {
  args: { initialPath: `${base}/chat/new?q=${encodeURIComponent(SYNC_QUESTION)}` },
}

function createSteeringDemo(): Responder {
  let active: { signal: AbortSignal; finish: (guidance: string) => void } | undefined
  const respond: Responder = async function* (_prompt, signal) {
    const guidance = new Promise<string>((resolve) => {
      const finish = (text: string) => {
        clearTimeout(timer)
        signal.removeEventListener('abort', onAbort)
        if (active?.signal === signal) active = undefined
        resolve(text)
      }
      const onAbort = () => finish('')
      const timer = setTimeout(onAbort, 20_000)
      signal.addEventListener('abort', onAbort, { once: true })
      active = { signal, finish }
    })
    yield { type: 'content', delta: 'I’m preparing your summary. ' }
    const text = await guidance
    if (signal.aborted) return
    yield {
      type: 'content',
      delta: text ? `I’ll focus this reply on: ${text}` : 'Here is the general summary.',
    }
    yield { type: 'done' }
  }
  respond.steer = (text, signal) => {
    if (signal !== active?.signal) return false
    active.finish(text)
    return true
  }
  return respond
}

function LiveSteeringDemo() {
  const [responder] = useState(createSteeringDemo)
  return <AppShell initialPath={`${base}/chat`} chatResponder={() => responder} />
}

/** Select Add to the reply under Chat features, start a question, then send guidance during its reply. */
export const LiveSteering: Story = { render: () => <LiveSteeringDemo /> }

/** Stop and send is disabled by the tenant in Settings and the composer. */
export const ReplyActionsRestricted: Story = {
  args: {
    initialPath: `${base}/chat/c/failed-syncs`,
    disabledReplySendActions: (id) => (id === DEFAULT_TENANT_ID ? ['stop-and-send'] : undefined),
  },
}

/** A past chat while it is fetched: placeholders where the thread will be, the composer waiting. */
export const LoadingConversation: Story = {
  args: {
    initialPath: `${base}/chat/c/failed-syncs`,
    renderSpace: ({ space, path, base: tenantBase }: SpacePageProps) =>
      space === 'chat' ? (
        <ChatSpace path={path} base={tenantBase} conversationLoading />
      ) : undefined,
  },
}
