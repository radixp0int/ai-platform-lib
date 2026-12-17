import { useEffect, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { LoadMore } from './load-more'
import type { LoadMoreProps } from './types'
import { useInfinitePages, type FetchPage } from './useInfinitePages'

const meta = {
  title: 'Components/LoadMore',
  component: LoadMore,
  tags: ['autodocs'],
  args: { hasMore: true, loading: false, onLoadMore: fn(), auto: false },
  decorators: [(Story) => <div className="w-96">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'The tail of a list that grows. It fetches nothing and holds no rows: the host owns the list and the request, and this reports that more is wanted. `auto` is off in the state stories so that looking at one does not fire it.',
      },
    },
  },
} satisfies Meta<typeof LoadMore>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/** A page is in flight. The button stays where it is, so focus does too. */
export const Loading: Story = { args: { loading: true } }

/** A failure stops loading on scroll; only Retry asks again. */
export const Failed: Story = { args: { error: true } }

/** The host's own words for what went wrong. */
export const FailedWithMessage: Story = {
  args: { error: 'The history service timed out.' },
}

export const End: Story = { args: { hasMore: false } }

export const CustomLabels: Story = {
  args: { labels: { loadMore: 'Cargar más', loading: 'Cargando…' } },
}

const TOTAL = 95
const PAGE = 20

/** A host: it owns the rows, the count and the (pretend) request. */
function RowsHost({ failOnce = false, ...props }: Partial<LoadMoreProps> & { failOnce?: boolean }) {
  const [count, setCount] = useState(PAGE)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const failed = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const loadMore = () => {
    if (loading) return
    setLoading(true)
    setError(false)
    timer.current = setTimeout(() => {
      setLoading(false)
      if (failOnce && !failed.current) {
        failed.current = true
        return setError(true)
      }
      setCount((shown) => Math.min(TOTAL, shown + PAGE))
    }, 600)
  }

  return (
    <div
      role="region"
      aria-label="Rows"
      tabIndex={0}
      className="h-80 overflow-y-auto rounded-surface border border-line bg-panel-solid"
    >
      <ul>
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="border-b border-line px-4 py-2.5 text-ui-small text-ink">
            Row {index + 1}
          </li>
        ))}
      </ul>
      <LoadMore
        {...props}
        hasMore={count < TOTAL}
        loading={loading}
        error={error}
        onLoadMore={() => {
          props.onLoadMore?.()
          loadMore()
        }}
      />
    </div>
  )
}

/** Scroll the panel: each page arrives before the end of the one above it. */
export const LoadsOnScroll: Story = {
  args: { auto: true },
  render: (args) => <RowsHost {...args} />,
}

/** `auto` off: nothing loads until the button is pressed. */
export const ButtonOnly: Story = {
  render: (args) => <RowsHost {...args} />,
}

/** The second page fails once. Scrolling does not retry it; the button does. */
export const FailsThenRecovers: Story = {
  args: { auto: true },
  render: (args) => <RowsHost {...args} failOnce />,
}

type Row = { id: string }
const rowId = (row: Row) => row.id
const EVERY_ROW: Row[] = Array.from({ length: 60 }, (_, index) => ({ id: `Row ${index + 1}` }))

/** A `Page<T>` endpoint over those rows, 600ms a page, that can be cancelled. */
const fetchRows: FetchPage<Row> = ({ page, size, sort }, signal) =>
  new Promise((resolve) => {
    const timer = setTimeout(() => {
      const content = EVERY_ROW.slice((page - 1) * size, page * size)
      const totalPages = Math.ceil(EVERY_ROW.length / size)
      resolve({
        content,
        page,
        size,
        elements: content.length,
        offset: (page - 1) * size + 1,
        first: page === 1,
        last: page >= totalPages,
        totalElements: EVERY_ROW.length,
        totalPages,
        sort,
      })
    }, 600)
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  })

function PagedHost() {
  const { items, total, hasMore, loading, failed, loadMore } = useInfinitePages(fetchRows, {
    size: 20,
    getId: rowId,
  })
  return (
    <div className="flex flex-col gap-2">
      <p aria-live="polite" className="text-ui-small text-ink-soft">
        {total === null ? 'Loading…' : `${items.length} of ${total} rows`}
      </p>
      <div
        role="region"
        aria-label="Rows"
        tabIndex={0}
        className="h-80 overflow-y-auto rounded-surface border border-line bg-panel-solid"
      >
        <ul>
          {items.map((row) => (
            <li key={row.id} className="border-b border-line px-4 py-2.5 text-ui-small text-ink">
              {row.id}
            </li>
          ))}
        </ul>
        <LoadMore hasMore={hasMore} loading={loading} error={failed} onLoadMore={loadMore} />
      </div>
    </div>
  )
}

/**
 * The host half over a `?page=` endpoint: `useInfinitePages` owns the page
 * number, the request in flight and the rows so far, and `LoadMore` only says
 * that more is wanted.
 */
export const OverPages: Story = { render: () => <PagedHost /> }
