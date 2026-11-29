// A facet index for the FacetFilters stories. One coherent corpus, so the counts
// agree with each other: every facet is an attribute of an order, and "items in
// scope" is the sum of each matching order's document count. Order Number is the
// high-cardinality group (one value per order) that forces lookup mode.
import { FACET_NULL_VALUE } from '../components/facet-filters'
import type {
  FacetGroup,
  FacetQuery,
  FacetSelection,
  FacetValue,
} from '../components/facet-filters'

export const ORDER_COUNT = 4200

const TEAMS: [string, string][] = [
  ['pur', 'Purchasing'],
  ['sup', 'Support — Alderfinch'],
  ['ops', 'Operations'],
  ['log', 'Logistics'],
  ['arc', 'Retired suppliers'],
  ['fac', 'Facilities'],
]

const CATEGORIES: [string, string][] = [
  ['pkg', 'Packaging'],
  ['cat', 'Catering'],
  ['trv', 'Travel'],
  ['utl', 'Utilities'],
  ['sof', 'Software'],
  ['rep', 'Repairs'],
  ['frt', 'Freight'],
  ['ret', 'Returns'],
]

const DOC_TYPES: [string, string][] = [
  ['tkt', 'Ticket'],
  ['rpt', 'Report'],
  ['inv', 'Invoice'],
  ['dlv', 'Delivery note'],
]

export const DATE_RANGES = [
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Year to date' },
]

export const FACET_TYPES = ['Supplier', 'Tag', 'Reference #', 'Amount over']

const TYPE_HINTS: Record<string, { placeholder: string; hint: string }> = {
  Supplier: {
    placeholder: 'Northwind Supply',
    hint: 'Matches the supplier name on each document.',
  },
  Tag: { placeholder: 'q3-offsite', hint: 'Tags applied in the help desk.' },
  'Reference #': { placeholder: 'PO-88213', hint: 'Order, ticket or invoice reference.' },
  'Amount over': { placeholder: '500', hint: 'Applied to the document total.' },
}

export function describeFacetType(type: string) {
  return TYPE_HINTS[type] ?? {}
}

type Order = {
  id: string
  team: string
  category: string
  docType: string
  daysAgo: number
  items: number
}

/** Deterministic, so every story run tells the same story. */
function lcg(seed: number) {
  let state = seed
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648
    return state / 2147483648
  }
}

const orders: Order[] = (() => {
  const random = lcg(ORDER_COUNT)
  const out: Order[] = []
  for (let i = 0; i < ORDER_COUNT; i += 1) {
    const id = String(100000000 + ((i * 7919) % 89999999))
    // A handful carry no team — why the group is nullable.
    const team = random() < 0.01 ? FACET_NULL_VALUE : TEAMS[Math.floor(random() * TEAMS.length)][0]
    const category = CATEGORIES[Math.floor(random() * CATEGORIES.length)][0]
    const docType = DOC_TYPES[Math.floor(random() * DOC_TYPES.length)][0]
    // Retired suppliers are all historical, so "Last 30 days" greys them out.
    const daysAgo =
      team === 'arc' ? 120 + Math.floor(random() * 200) : [3, 12, 45, 200][Math.floor(random() * 4)]
    out.push({ id, team, category, docType, daysAgo, items: 1 + Math.floor(random() * 9) })
  }
  return out
})()

type Criteria = { selection: FacetSelection; days: number; queries: FacetQuery[] }

/** Standard faceted semantics: a group's own counts ignore its own picks. */
function matches(
  order: Order,
  { selection, days, queries }: Criteria,
  skip: string | null,
): boolean {
  if (order.daysAgo > days) return false
  const pick = (key: string, value: string) =>
    skip === key || !selection[key]?.length || selection[key].includes(value)
  if (
    !pick('teams', order.team) ||
    !pick('categories', order.category) ||
    !pick('docType', order.docType)
  )
    return false
  if (skip !== 'orders') {
    const picked = selection.orders ?? []
    const orderQueries = queries.filter((q) => q.groupKey === 'orders')
    if (picked.length || orderQueries.length) {
      if (!picked.includes(order.id) && !orderQueries.some((q) => order.id.includes(q.query)))
        return false
    }
  }
  return true
}

function bucket(
  c: Criteria,
  key: string,
  field: keyof Order,
  options: [string, string][],
  nullable = false,
) {
  const totals = new Map<string, number>()
  for (const order of orders) {
    if (!matches(order, c, key)) continue
    const v = String(order[field])
    totals.set(v, (totals.get(v) ?? 0) + order.items)
  }
  const values: FacetValue[] = options.map(([value, label]) => ({
    value,
    label,
    count: totals.get(value) ?? 0,
  }))
  if (nullable)
    values.push({
      value: FACET_NULL_VALUE,
      label: 'No team',
      count: totals.get(FACET_NULL_VALUE) ?? 0,
    })
  return values
}

/** Stands in for `POST /facets`. */
export function queryFacets(selection: FacetSelection, days: number, queries: FacetQuery[] = []) {
  const c: Criteria = { selection, days, queries }
  let total = 0
  for (const order of orders) if (matches(order, c, null)) total += order.items
  const groups: FacetGroup[] = [
    {
      key: 'teams',
      label: 'Teams',
      values: bucket(c, 'teams', 'team', TEAMS, true),
      cardinality: 7,
      nullable: true,
    },
    {
      key: 'categories',
      label: 'Categories',
      values: bucket(c, 'categories', 'category', CATEGORIES),
      cardinality: 8,
    },
    {
      key: 'docType',
      label: 'Document type',
      values: bucket(c, 'docType', 'docType', DOC_TYPES),
      cardinality: 4,
    },
  ]
  return { total, groups }
}

/** Stands in for `POST /facets/orders/search` — a page of matches plus totals. */
export function searchOrders(
  selection: FacetSelection,
  days: number,
  query: string,
  limit: number,
  queries: FacetQuery[] = [],
) {
  const c: Criteria = { selection, days, queries }
  const q = query.trim()
  const hits = orders.filter((order) => (!q || order.id.includes(q)) && matches(order, c, 'orders'))
  const page = hits.slice(0, limit)
  // Picks travel with the page, or a virtualised row would drop them.
  const seen = new Set(page.map((l) => l.id))
  const picked = orders.filter((o) => selection.orders?.includes(o.id) && !seen.has(o.id))
  return {
    values: [...picked, ...page].map((o) => ({ value: o.id, count: o.items })),
    loaded: page.length,
    matchCount: hits.length,
    hasMore: hits.length > page.length,
  }
}
