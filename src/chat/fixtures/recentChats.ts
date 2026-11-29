/**
 * The demo's conversation history, as the chat menu and the recent chats panel
 * list it. One copy, so two surfaces cannot show different sets of topics.
 *
 * The topics mix supplier and support questions: the same assistant serves
 * someone checking an order and a team lead chasing an escalation, and showing
 * both in one history is the quickest way to say so.
 *
 * Newest first. Ages are stored as `daysAgo` rather than as literal dates so
 * the history never goes stale: a hardcoded "12 July" reads as a dead fixture
 * the moment someone looks at it in September.
 */
type RecentChatSeed = {
  id: string
  title: string
  /** Opening line of the answer, as the cards preview it. */
  snippet: string
  daysAgo: number
}

const seeds: RecentChatSeed[] = [
  {
    id: 'duplicate-invoices',
    title: 'Duplicate invoice checks',
    snippet:
      'Three invoices are waiting on a pay or hold decision, and the cutoff for today is 14:00 ET…',
    daysAgo: 2,
  },
  {
    id: 'delivery-window',
    title: 'Delivery window for the Harbor Street order',
    snippet:
      'A two-day window covers the usual delay with room to spare; express is only worth it if…',
    daysAgo: 3,
  },
  {
    id: 'delivery-notes',
    title: 'Matching delivery notes to orders',
    snippet:
      'Most unmatched items here are short deliveries against a single order rather than true errors…',
    daysAgo: 5,
  },
  {
    id: 'reorder',
    title: 'Stock reorder thresholds',
    snippet:
      'Raising the reorder point would have held 400 more cartons last month, against roughly two…',
    daysAgo: 8,
  },
  {
    id: 'escalation',
    title: 'Escalation paths for priority tickets',
    snippet:
      'A named backup covers the gap without a new rota; the duty lead only needs paging if…',
    daysAgo: 13,
  },
  {
    id: 'cutoffs',
    title: 'Order cutoff times by region',
    snippet:
      'US orders run to 17:00 ET, but Europe closes earlier because dispatch follows the local…',
    daysAgo: 20,
  },
  {
    id: 'service-report',
    title: 'Reading the monthly service report',
    snippet:
      'Service credits offset missed targets before they are billed, so the net line is what…',
    daysAgo: 27,
  },
]

/** Short relative age for the sidebar rail, which is too narrow for a date. */
function shortAge(daysAgo: number): string {
  if (daysAgo < 7) return `${daysAgo}d`
  return `${Math.round(daysAgo / 7)}w`
}

/** Full date for the roomier cards on the centred page. */
function dateLabel(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export type DemoRecentChat = {
  id: string
  title: string
  snippet: string
  /** e.g. `2d`, `3w` */
  when: string
  /** e.g. `18 Sept` */
  date: string
}

export const recentChats: DemoRecentChat[] = seeds.map((s) => ({
  id: s.id,
  title: s.title,
  snippet: s.snippet,
  when: shortAge(s.daysAgo),
  date: dateLabel(s.daysAgo),
}))
