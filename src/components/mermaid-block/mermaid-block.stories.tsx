import type { Meta, StoryObj } from '@storybook/react-vite'
import { mermaidSource } from '../../chat/fixtures/chat'
import {
  mermaidBarAndLineChartSource,
  mermaidBarChartSource,
  mermaidHorizontalBarChartSource,
  mermaidLineChartSource,
  mermaidPieChartSource,
} from '../../chat/fixtures/charts'
import { MermaidBlock } from './mermaid-block'

const SEQUENCE = `sequenceDiagram
  participant I as Initiator
  participant A as Approver
  participant W as Warehouse
  I->>A: Submit order
  A->>A: Check address
  A->>W: Release
  W-->>I: Confirmation`

const CLASS = `classDiagram
  class Ticket {
    +String id
    +Priority priority
    +assign(agent)
  }
  class Agent {
    +String name
    +reply(ticket)
  }
  class Team
  Team "1" --> "*" Agent : employs
  Agent "1" --> "*" Ticket : owns`

const STATE = `stateDiagram-v2
  [*] --> Open
  Open --> InProgress : picked up
  InProgress --> Waiting : needs customer
  Waiting --> InProgress : customer replied
  InProgress --> Resolved : fixed
  Resolved --> [*]`

const ER = `erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ LINE_ITEM : contains
  PRODUCT ||--o{ LINE_ITEM : "appears in"`

const meta = {
  title: 'Components/MermaidBlock',
  component: MermaidBlock,
  tags: ['autodocs'],
  args: { code: mermaidSource, streaming: false },
  decorators: [(Story) => <div className="max-w-3xl">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'A ` ```mermaid ` fence as a diagram. The renderer (`beautiful-mermaid`) is lazily imported, so it costs nothing until a diagram appears — this story is the first thing in Storybook that fetches it. While `streaming`, only complete lines are drawn and the last good diagram stays up.',
      },
    },
  },
} satisfies Meta<typeof MermaidBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Flowchart: Story = {}

export const Sequence: Story = { args: { code: SEQUENCE } }

export const Class: Story = { args: { code: CLASS } }

export const State: Story = { args: { code: STATE } }

export const EntityRelationship: Story = { args: { code: ER } }

/** `xychart-beta` with one `bar` series. */
export const BarChart: Story = { args: { code: mermaidBarChartSource } }

/** `xychart-beta` with one `line` series. */
export const LineChart: Story = { args: { code: mermaidLineChartSource } }

/** A `bar` and a `line` series on the same axis. */
export const BarAndLineChart: Story = { args: { code: mermaidBarAndLineChartSource } }

/** `xychart-beta horizontal` lays the bars on their side. */
export const HorizontalBarChart: Story = { args: { code: mermaidHorizontalBarChartSource } }

/** A kind Mermaid knows but this renderer cannot draw: one sentence, then the source. */
export const Unsupported: Story = { args: { code: mermaidPieChartSource } }

/** The fence is still open and the last line is half-written. */
export const Streaming: Story = {
  args: {
    code: mermaidSource.split('\n').slice(0, 4).join('\n') + '\n  D --> E[Second appro',
    streaming: true,
  },
}

/** Reported as an error only once the fence has closed. */
export const Invalid: Story = { args: { code: 'flowchart LR\n  A -->> B -- ??' } }
