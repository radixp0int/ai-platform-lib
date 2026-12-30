import type { Meta, StoryObj } from '@storybook/react-vite'
import { PageBand } from '../page-header'
import { DataTable, type Column } from '../data-table'
import { GridCard } from './grid-card'

type Source = { id: string; name: string; documents: number }

const SOURCES: Source[] = [
  { id: 'policies', name: 'Policy library', documents: 412 },
  { id: 'contracts', name: 'Supplier contracts', documents: 188 },
  { id: 'support', name: 'Support articles', documents: 960 },
]

const COLUMNS: Column<Source>[] = [
  { id: 'name', header: 'Source', cell: (s) => s.name },
  { id: 'documents', header: 'Documents', cell: (s) => s.documents.toLocaleString('en-US') },
]

const meta = {
  title: 'Components/Grid card',
  component: GridCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The card a list page’s grid sits in: a heading, a line under it, then the grid. The heading is optional: under a page title that already names the list, give `label` instead and let the grid lead with its count. Put the card in a `PageBand` and it lifts over the bottom of the band.',
      },
    },
  },
  args: {
    title: 'Sources',
    line: '3 connected, all syncing',
    children: <DataTable caption="Sources" columns={COLUMNS} rows={SOURCES} rowId={(s) => s.id} />,
  },
} satisfies Meta<typeof GridCard>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** No line under the title. */
export const TitleOnly: Story = { args: { line: undefined } }

/**
 * No title: the page heading already names the list, so the grid leads with its
 * own count and `label` names the region.
 */
export const Untitled: Story = { args: { title: undefined, line: undefined, label: 'Sources' } }

/** Under a page's band, where it is drawn to sit. */
export const OverAPageBand: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <PageBand title="Ingestion" description="Documents and API sources.">
      <div className="px-6 pb-6">
        <GridCard {...args} />
      </div>
    </PageBand>
  ),
}
