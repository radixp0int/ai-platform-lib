import type { Meta, StoryObj } from '@storybook/react-vite'
import { Toaster } from '../../primitives/toast'
import { useDemoQuery } from '../data-grid/demo-query.fixtures'
import { DataTable } from '../data-table'
import { RefreshButton } from './refresh-button'

const DOCS = `
Refresh for a list. Give \`onRefresh\` the work and return its promise: the arrow
turns until it settles, then a tick, or a red cross and an error toast. TanStack
Query's \`refetch\` works as it is, its failures included.

\`DataGrid\` draws one itself from \`query\` or \`onRefresh\`. Use this component for
a \`DataTable\`, in its \`toolbar\`. Mount \`Toaster\` once for the error toast.
`

const meta = {
  title: 'Components/RefreshButton',
  component: RefreshButton,
  tags: ['autodocs'],
  parameters: { layout: 'padded', docs: { description: { component: DOCS } } },
  args: { onRefresh: () => new Promise((resolve) => setTimeout(resolve, 900)) },
  decorators: [
    // The transform keeps the toast inside its story on the Docs page.
    (Story) => (
      <div className="relative min-h-40 [transform:translateZ(0)]">
        <Story />
        <Toaster />
      </div>
    ),
  ],
} satisfies Meta<typeof RefreshButton>

export default meta
type Story = StoryObj<typeof meta>

/** Press it: a turning arrow, a tick, then the arrow again. */
export const Default: Story = {}

/** A refresh that rejects shows a red cross and raises the error toast. */
export const Fails: Story = {
  args: {
    onRefresh: () => new Promise((_, reject) => setTimeout(() => reject(new Error('down')), 900)),
    failedMessage: 'Couldn’t refresh tenants',
  },
}

function TableHost() {
  const query = useDemoQuery()
  return (
    <DataTable
      caption="Tenants"
      columns={[{ id: 'name', header: 'Name', cell: (row) => row.name }]}
      rows={[
        { id: '1', name: 'Alderfinch Group' },
        { id: '2', name: 'Bayshore Foods' },
      ]}
      rowId={(row) => row.id}
      loading={query.isFetching}
      toolbar={
        <div className="flex justify-end">
          <RefreshButton onRefresh={query.refetch} busy={query.isFetching} />
        </div>
      }
    />
  )
}

/** In a `DataTable`'s `toolbar`, with a query's `isFetching` running the table's lines. */
export const InATable: Story = { render: () => <TableHost /> }
