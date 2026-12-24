import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'
import { Composer } from '../composer'
import { emptySourceScope } from './source-scope'
import { SourcePicker } from './source-picker'
import type { PickerSource, SourcePickerProps, SourceScope } from './types'

const SOURCES: PickerSource[] = [
  {
    id: 'vendor-contracts',
    name: 'Vendor contracts',
    kind: 'Shared drive',
    note: { text: 'Syncing' },
    count: 412,
  },
  { id: 'help-centre', name: 'Help centre articles', kind: 'Website', count: 238 },
  { id: 'catalogue', name: 'Product catalogue feed', kind: 'API', count: 157 },
  { id: 'runbooks', name: 'Incident runbooks', kind: 'Shared drive', count: 121 },
  {
    id: 'pricing',
    name: 'Pricing sheets API',
    kind: 'API',
    note: { text: 'Not synced since Nov 23', warning: true },
    count: 86,
  },
  {
    id: 'release-notes',
    name: 'Release notes',
    kind: 'Website',
    note: { text: 'Waiting for first sync' },
    count: 0,
    disabled: true,
  },
]

/** The picker is controlled: a host holds the scope, and counts what it covers. */
function Picker({
  initial = emptySourceScope(),
  ...props
}: Omit<SourcePickerProps, 'value' | 'onValueChange' | 'onChange'> & { initial?: SourceScope }) {
  const [scope, setScope] = useState(initial)
  const count = props.sources
    .filter((s) => scope.picked.length === 0 || scope.picked.some((p) => p.id === s.id))
    .reduce((total, s) => total + (s.count ?? 0), 0)
  return <SourcePicker count={count} {...props} value={scope} onValueChange={setScope} />
}

const meta = {
  title: 'Chat/Components/SourcePicker',
  component: SourcePicker,
  tags: ['autodocs'],
  args: {
    value: emptySourceScope(),
    onValueChange: fn(),
    sources: SOURCES,
    unit: 'documents',
  },
  render: ({ value, onValueChange: _, ...args }) => <Picker initial={value} {...args} />,
  decorators: [(Story) => <div className="flex h-[34rem] items-start">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'What the next question reads, chosen where it is asked: a button for the composer’s `tools` that says so, and a short list under it with a date range. A short list is searched in the picker. For a long one, pass `onSearch`: the app answers, and a search can be used as one filter. `onAllFilters` adds a button to the app’s full filters. Record the scope on each question with `sourceScopeChips`, and put a record back with `sourceScopeFromChips`.',
      },
    },
  },
} satisfies Meta<typeof SourcePicker>
export default meta
type Story = StoryObj<typeof meta>

/** Nothing picked: every source is read. */
export const Default: Story = {}

/** The button says what the next question reads, with a way back to everything. */
export const Narrowed: Story = {
  args: {
    value: {
      picked: [
        { id: 'vendor-contracts', name: 'Vendor contracts' },
        { id: 'pricing', name: 'Pricing sheets API' },
      ],
      range: '30',
    },
  },
}

/** Filters set elsewhere show on the button too. */
export const OtherFiltersOn: Story = {
  args: { moreFilters: 1 },
}

/** `onAllFilters` adds the button. The app decides what it opens. */
export const WithAllFilters: Story = {
  render: ({ value, onValueChange: _, ...args }) => {
    function Page() {
      const [opened, setOpened] = useState(false)
      return (
        <div className="flex flex-col items-start gap-3">
          <Picker initial={value} {...args} onAllFilters={() => setOpened(true)} />
          {opened && <p className="text-ui-sm text-ink-soft">The app’s full filters open here.</p>}
        </div>
      )
    }
    return <Page />
  },
}

const FOLDERS = ['Contracts', 'Invoices', 'Onboarding', 'Insurance']
const SUPPLIERS = ['Harbor Street', 'Copperleaf', 'Northwind', 'Bayshore', 'Kestrel']

/** Stands in for the app's search: how many match, and the first fifty. */
function searchFolders(query: string) {
  const wanted = query.toLowerCase()
  const pairs = SUPPLIERS.flatMap((s) => FOLDERS.map((f) => `${s} · ${f}`)).filter((name) =>
    name.toLowerCase().includes(wanted),
  )
  const names = Array.from(
    { length: 50 },
    (_, i) => `${pairs[i % pairs.length]} ${2026 - Math.floor(i / pairs.length)}`,
  )
  return {
    matchCount: Math.round((20412 * pairs.length) / 20),
    sources: pairs.length
      ? names.map((name, i): PickerSource => ({
          id: name,
          name,
          kind: 'Shared drive',
          count: 3 + ((i * 7) % 40),
        }))
      : [],
  }
}

const LATELY: PickerSource[] = [
  { id: 'Copperleaf · Contracts 2026', name: 'Copperleaf · Contracts 2026', count: 36 },
  { id: 'Northwind · Invoices 2026', name: 'Northwind · Invoices 2026', count: 29 },
  { id: 'Kestrel · Contracts 2025', name: 'Kestrel · Contracts 2025', count: 3 },
]

function LongPicker({
  initial = emptySourceScope(),
  ...props
}: Omit<SourcePickerProps, 'value' | 'onValueChange' | 'onChange' | 'sources'> & {
  initial?: SourceScope
}) {
  const [scope, setScope] = useState(initial)
  const [query, setQuery] = useState('')
  const found = query ? searchFolders(query) : null
  return (
    <SourcePicker
      {...props}
      value={scope}
      onValueChange={setScope}
      sources={found ? found.sources : LATELY}
      onSearch={setQuery}
      matchCount={found?.matchCount}
      total={20412}
    />
  )
}

/** `onSearch`: the app answers, and "Use as a filter" covers every match at once. */
export const LongList: Story = {
  render: ({ value, onValueChange: _, sources: __, ...args }) => (
    <LongPicker initial={value} {...args} onAllFilters={() => undefined} />
  ),
}

/** In the composer's `tools`. Near the foot of the window, it opens upward. */
export const InComposer: Story = {
  decorators: [
    (Story) => <div className="flex h-[40rem] w-full max-w-3xl items-end">{Story()}</div>,
  ],
  render: ({ value, onValueChange: _, ...args }) => (
    <Composer docked onSubmit={() => undefined} tools={<Picker initial={value} {...args} />} />
  ),
}
