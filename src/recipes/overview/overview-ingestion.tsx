import { useState } from 'react'
import { DataTable, type Column } from '../../components/data-table'
import { SectionCard } from '../../components/section-card'
import { shortDate } from '../../fixtures/as-of-today'
import { ButtonLink } from '../../primitives/button'
import { PlusIcon } from '../../primitives/icons'
import { Link } from '../../primitives/link'
import { Pill } from '../../primitives/pill'
import { SearchField } from '../../primitives/search-field'
import {
  KIND_LABEL,
  SOURCES,
  STATUS_LABEL,
  STATUS_TONE,
  type Source,
} from '../ingestion/ingestion.fixtures'

const sources = SOURCES.toSorted((a, b) => b.synced.localeCompare(a.synced))
const uploads = sources.filter((source) => source.kind === 'upload')
const status: Column<Source> = {
  id: 'status',
  header: 'Status',
  width: '112px',
  cell: (source) => (
    <Pill tone={STATUS_TONE[source.status]} variant="outline" size="sm" dot>
      {STATUS_LABEL[source.status]}
    </Pill>
  ),
}
const documents: Column<Source> = {
  id: 'documents',
  header: 'Documents',
  width: '136px',
  hideBelow: 'sm',
  cell: (source) => (
    <span className="tabular-nums">{source.documents.toLocaleString('en-US')}</span>
  ),
}
const updated: Column<Source> = {
  id: 'synced',
  header: 'Last update',
  width: '128px',
  hideBelow: 'md',
  cell: (source) => (
    <span className="whitespace-nowrap text-ink-soft">{shortDate(source.synced)}</span>
  ),
}
const uploadColumns: Column<Source>[] = [
  {
    id: 'name',
    header: 'Document upload',
    cell: (source) => (
      <span className="block truncate font-bold text-ink-strong">{source.name}</span>
    ),
  },
  status,
  documents,
  {
    id: 'owner',
    header: 'Uploaded by',
    width: '180px',
    hideBelow: 'lg',
    cell: (source) => <span className="block truncate text-ink-soft">{source.owner}</span>,
  },
  updated,
]
const dataColumns: Column<Source>[] = [
  {
    id: 'name',
    header: 'Source',
    cell: (source) => (
      <span className="block truncate font-bold text-ink-strong">{source.name}</span>
    ),
  },
  {
    id: 'kind',
    header: 'Type',
    width: '130px',
    hideBelow: 'md',
    cell: (source) => <span className="text-ink-soft">{KIND_LABEL[source.kind]}</span>,
  },
  status,
  documents,
  updated,
]

export function OverviewIngestion({ base }: { base: string }) {
  const [query, setQuery] = useState('')
  const term = query.trim().toLocaleLowerCase()
  const matched = sources.filter((source) =>
    `${source.name} ${source.owner} ${KIND_LABEL[source.kind]} ${STATUS_LABEL[source.status]}`
      .toLocaleLowerCase()
      .includes(term),
  )
  return (
    <>
      <SectionCard
        title="Document uploads"
        description="Upload files and track their ingestion status."
        action={
          <ButtonLink
            href={`${base}/ingestion/new`}
            variant="primary"
            icon={<PlusIcon width={15} height={15} />}
          >
            Upload documents
          </ButtonLink>
        }
        className="bg-panel-solid"
      >
        <DataTable
          caption="Recent document uploads"
          rows={uploads}
          columns={uploadColumns}
          rowId={(source) => source.id}
          minWidth="none"
          minBodyHeight="0px"
        />
      </SectionCard>
      <SectionCard
        title="Ingestion data"
        description="Track source data, document counts, and ingestion status."
        action={<Link href={`${base}/ingestion`}>Open Ingestion ›</Link>}
        className="bg-panel-solid"
        footer={<Link href={`${base}/ingestion`}>View all ingestion data ›</Link>}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <SearchField
            type="search"
            label="Search ingestion data"
            placeholder="Search sources, owners, or status…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            containerClassName="min-w-0 flex-[1_1_260px]"
          />
          <span role="status" className="text-xs text-ink-soft">
            {Math.min(matched.length, 6)} of {matched.length} sources
          </span>
        </div>
        <DataTable
          caption="Ingestion data"
          rows={matched.slice(0, 6)}
          columns={dataColumns}
          rowId={(source) => source.id}
          minWidth="none"
          minBodyHeight="0px"
          labels={{
            emptyTitle: 'No ingestion data matches',
            emptyBody: 'Try another source, owner, or status.',
          }}
        />
      </SectionCard>
    </>
  )
}
