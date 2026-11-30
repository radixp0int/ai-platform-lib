import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Meter } from '../../../primitives/meter'
import { SurfacesProvider, SurfaceStore, type A2uiServerMessage } from '../../engine/a2ui'
import { A2uiSurface } from './a2ui-surface'
import { chatCatalog } from './catalog'
import type { A2uiSurfaceProps, Catalog } from './types'

/** What an agent sends to draw the damaged-delivery form. */
const DELIVERY: A2uiServerMessage[] = [
  {
    version: '1.0',
    createSurface: {
      surfaceId: 'delivery',
      dataModel: { order: 'PO-4821', reason: 'damaged', note: '', replace: true },
      components: [
        { id: 'root', component: 'Card', child: 'form' },
        {
          id: 'form',
          component: 'Column',
          children: ['title', 'facts', 'reason', 'note', 'replace', 'buttons'],
        },
        { id: 'title', component: 'Text', variant: 'h3', text: 'Report a delivery problem' },
        {
          id: 'facts',
          component: 'DescriptionList',
          items: [
            { label: 'Order', value: { '@path': '/order' } },
            { label: 'Supplier', value: 'Harbor Street Supply Co.' },
          ],
        },
        {
          id: 'reason',
          component: 'ChoicePicker',
          label: 'What went wrong?',
          value: { '@path': '/reason' },
          options: [
            { label: 'Damaged', value: 'damaged', description: 'Arrived broken or unusable' },
            { label: 'Short', value: 'short', description: 'Fewer items than ordered' },
          ],
        },
        {
          id: 'note',
          component: 'TextField',
          variant: 'longText',
          label: 'Anything to add?',
          value: { '@path': '/note' },
        },
        {
          id: 'replace',
          component: 'CheckBox',
          label: 'Ask for a replacement',
          value: { '@path': '/replace' },
        },
        { id: 'buttons', component: 'Row', justify: 'end', children: ['send'] },
        { id: 'send-label', component: 'Text', text: 'Send report' },
        {
          id: 'send',
          component: 'Button',
          variant: 'primary',
          child: 'send-label',
          // The context is read from the data model at the moment of the press.
          action: {
            event: {
              name: 'report_delivery',
              userMessage: 'Sent the delivery report',
              context: {
                order: { '@path': '/order' },
                reason: { '@path': '/reason' },
                note: { '@path': '/note' },
                replace: { '@path': '/replace' },
              },
            },
          },
        },
      ],
    },
  },
]

/** What the agent answers the press with: the same surface, redrawn. */
const FILED: A2uiServerMessage[] = [
  {
    version: '1.0',
    updateComponents: {
      surfaceId: 'delivery',
      components: [
        { id: 'root', component: 'Card', child: 'filed' },
        { id: 'filed', component: 'Notice', tone: 'success', text: 'Report RET-2041 is filed.' },
      ],
    },
  },
]

/** The other inputs: a number, a date, several choices, and two small pieces of ours. */
const VISIT: A2uiServerMessage[] = [
  {
    version: '1.0',
    createSurface: {
      surfaceId: 'visit',
      dataModel: { pallets: '12', day: '2026-12-04', needs: ['dock'] },
      components: [
        { id: 'root', component: 'Column', children: ['head', 'pallets', 'day', 'needs', 'rule'] },
        { id: 'head', component: 'Row', justify: 'spaceBetween', children: ['title', 'state'] },
        { id: 'title', component: 'Text', variant: 'h3', text: 'Book a collection' },
        { id: 'state', component: 'Pill', tone: 'warning', text: 'Not booked' },
        {
          id: 'pallets',
          component: 'TextField',
          variant: 'number',
          label: 'Pallets',
          value: { '@path': '/pallets' },
        },
        {
          id: 'day',
          component: 'DateTimeInput',
          label: 'Collection day',
          min: '2026-12-01',
          value: { '@path': '/day' },
        },
        {
          id: 'needs',
          component: 'ChoicePicker',
          variant: 'multipleSelection',
          label: 'The driver needs',
          value: { '@path': '/needs' },
          options: [
            { label: 'A loading dock', value: 'dock' },
            { label: 'A tail lift', value: 'lift' },
          ],
        },
        { id: 'rule', component: 'Divider' },
      ],
    },
  },
]

/** A surface whose `root` has not arrived: components can stream in any order. */
const STREAMING: A2uiServerMessage[] = [
  { version: '1.0', createSurface: { surfaceId: 'streaming' } },
]

/** A component name of the host's own, drawn by its entry in the catalog. */
const PROGRESS: A2uiServerMessage[] = [
  {
    version: '1.0',
    createSurface: {
      surfaceId: 'progress',
      dataModel: { received: 28 },
      components: [
        { id: 'root', component: 'Column', children: ['title', 'meter'] },
        { id: 'title', component: 'Text', variant: 'h4', text: 'Items received' },
        { id: 'meter', component: 'Progress', value: { '@path': '/received' }, max: 40 },
      ],
    },
  },
]

const withProgress: Catalog = {
  ...chatCatalog,
  Progress: (p) => (
    <Meter value={Number(p.read(p.component.value))} max={Number(p.component.max)} />
  ),
}

/**
 * What a conversation gives its surfaces: a store to draw them from, and
 * somewhere to hear a button press. In a chat, `useChat` provides both as
 * `surfaces` and `sendAction`.
 */
function SurfaceHost({
  messages,
  reply,
  ...surface
}: A2uiSurfaceProps & {
  /** The agent's messages, applied in order. */
  messages: A2uiServerMessage[]
  /** What the agent sends back after a press. Without it, the surface waits. */
  reply?: A2uiServerMessage[]
}) {
  const [store] = useState(() => {
    const created = new SurfaceStore()
    created.apply(messages)
    return created
  })
  const [sent, setSent] = useState('')
  return (
    <SurfacesProvider
      value={{
        store,
        onAction: (action) => {
          // Locked until the agent answers, so a press cannot be sent twice.
          store.lock(action.surfaceId)
          setSent(JSON.stringify(action.context))
          if (reply) setTimeout(() => store.apply(reply), 600)
        },
      }}
    >
      <A2uiSurface {...surface} />
      {sent && (
        <p className="mt-3 font-mono text-xs break-all text-ink-soft">The agent received {sent}</p>
      )}
    </SurfacesProvider>
  )
}

const meta = {
  title: 'Chat/Components/A2uiSurface',
  component: A2uiSurface,
  tags: ['autodocs', 'experimental'],
  decorators: [
    (Story) => (
      <div className="max-w-[34rem] p-4">
        <Story />
      </div>
    ),
  ],
  args: { surfaceId: 'delivery' },
  parameters: {
    docs: {
      description: {
        component:
          '**Experimental.** One surface an agent drew with A2UI 1.0: a form, a summary or a notice made of the components in a catalog. It reads the surface from `SurfacesProvider`, writes inputs back to its data model, and reports a button press with the values it held at that moment. `ChatMessage` places one for each surface an answer created. An agent can only place what the catalog lists; pass `catalog` to add to it or replace an entry.',
      },
    },
  },
} satisfies Meta<typeof A2uiSurface>

export default meta
type Story = StoryObj<typeof meta>

/** A form. Press Send report to see what the agent receives; it then waits. */
export const Form: Story = {
  render: (args) => <SurfaceHost {...args} messages={DELIVERY} />,
}

/** The agent answers the press by redrawing the surface. */
export const Answered: Story = {
  render: (args) => <SurfaceHost {...args} messages={DELIVERY} reply={FILED} />,
}

/** A number, a date and a choice of several. */
export const Inputs: Story = {
  args: { surfaceId: 'visit' },
  render: (args) => <SurfaceHost {...args} messages={VISIT} />,
}

/** Until `root` arrives, a placeholder holds the space. */
export const Loading: Story = {
  args: { surfaceId: 'streaming' },
  render: (args) => <SurfaceHost {...args} messages={STREAMING} />,
}

/** A catalog with an entry of the host's own. */
export const OwnCatalog: Story = {
  args: { surfaceId: 'progress', catalog: withProgress },
  render: (args) => <SurfaceHost {...args} messages={PROGRESS} />,
}
