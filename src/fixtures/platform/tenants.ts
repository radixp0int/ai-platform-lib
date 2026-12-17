// The demo's tenants — one list, read by the switcher and the shell's route
// guard, so they cannot disagree about who has what.
//
// The first three are the tenants the platform designs use (see
// /designs/platform-shell). The rest give the switcher's "load more" a list
// long enough to page.

/** The parts of the platform a tenant can be given. */
export type SpaceId = 'chat' | 'workflows' | 'insights' | 'ingestion'

export type TenantStatus = 'active' | 'pending' | 'suspended'

export type Tenant = {
  /** The slug in every route: `/t/<id>/…`. Fixed once created. */
  id: string
  name: string
  initials: string
  /** What the side menu lists and the route guard allows. */
  spaces: SpaceId[]
  status: TenantStatus
  contact: string
  /** ISO date. */
  created: string
}

export const SPACE_LABEL: Record<SpaceId, string> = {
  chat: 'Chat',
  workflows: 'Workflows',
  insights: 'Insights',
  ingestion: 'Ingestion',
}

export const SPACE_ORDER: SpaceId[] = ['chat', 'workflows', 'insights', 'ingestion']

const ALL: SpaceId[] = ['chat', 'workflows', 'insights', 'ingestion']

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'alderfinch-group',
    name: 'Alderfinch Group',
    initials: 'AG',
    spaces: ALL,
    status: 'active',
    contact: 'Dana Whitfield',
    created: '2026-01-06',
  },
  {
    id: 'alderfinch-retail',
    name: 'Alderfinch Retail',
    initials: 'AR',
    spaces: ['chat'],
    status: 'active',
    contact: 'Rachel Okafor',
    created: '2026-01-06',
  },
  {
    id: 'harbor-street',
    name: 'Harbor Street Supply',
    initials: 'HS',
    spaces: ['chat', 'workflows'],
    status: 'active',
    contact: 'Sam Raines',
    created: '2025-11-20',
  },
  {
    id: 'crestview',
    name: 'Crestview Builders',
    initials: 'CB',
    spaces: ALL,
    status: 'active',
    contact: 'Sarah Johnson',
    created: '2026-03-14',
  },
  {
    id: 'prosperity',
    name: 'Prosperity Labs',
    initials: 'PL',
    spaces: ['chat', 'insights'],
    status: 'active',
    contact: 'Michael Smith',
    created: '2026-03-12',
  },
  {
    id: 'liberty-print',
    name: 'Liberty Print & Pack',
    initials: 'LP',
    spaces: ['chat'],
    status: 'pending',
    contact: 'Emily Brown',
    created: '2026-03-09',
  },
  {
    id: 'horizon-logistics',
    name: 'Horizon Logistics',
    initials: 'HL',
    spaces: ['chat', 'workflows', 'ingestion'],
    status: 'active',
    contact: 'David Rodriguez',
    created: '2026-02-28',
  },
  {
    id: 'capstone-travel',
    name: 'Capstone Travel',
    initials: 'CT',
    spaces: ['chat'],
    status: 'suspended',
    contact: 'Jessica Nguyen',
    created: '2026-02-21',
  },
  {
    id: 'integrity-software',
    name: 'Integrity Software Corp.',
    initials: 'IC',
    spaces: ['chat', 'workflows'],
    status: 'active',
    contact: 'Christopher Lee',
    created: '2026-02-14',
  },
  {
    id: 'summit-community',
    name: 'Summit Community Clinics',
    initials: 'SC',
    spaces: ['chat', 'workflows'],
    status: 'active',
    contact: 'Ashley Taylor',
    created: '2026-02-02',
  },
  {
    id: 'pinnacle',
    name: 'Pinnacle Studios',
    initials: 'PS',
    spaces: ['chat'],
    status: 'pending',
    contact: 'Daniel Okafor',
    created: '2026-01-27',
  },
  {
    id: 'granite-state',
    name: 'Granite State Solar',
    initials: 'GS',
    spaces: ['chat', 'insights'],
    status: 'active',
    contact: 'Priya Raman',
    created: '2026-01-19',
  },
  {
    id: 'bayshore-foods',
    name: 'Bayshore Foods',
    initials: 'BF',
    spaces: ['chat', 'workflows'],
    status: 'active',
    contact: 'Marcus Webb',
    created: '2026-01-11',
  },
  {
    id: 'ironwood-health',
    name: 'Ironwood Health',
    initials: 'IH',
    spaces: ['chat'],
    status: 'suspended',
    contact: 'Helen Park',
    created: '2025-12-30',
  },
  {
    id: 'northgate-robotics',
    name: 'Northgate Robotics',
    initials: 'NR',
    spaces: ALL,
    status: 'active',
    contact: 'Tomas Alvarez',
    created: '2025-12-18',
  },
  {
    id: 'fairfield-studios',
    name: 'Fairfield Studios',
    initials: 'FS',
    spaces: ['chat'],
    status: 'pending',
    contact: 'Nia Coleman',
    created: '2025-12-04',
  },
  {
    id: 'redstone',
    name: 'Redstone Energy',
    initials: 'RE',
    spaces: ['chat', 'workflows', 'insights'],
    status: 'active',
    contact: 'Owen Fitzgerald',
    created: '2025-11-22',
  },
]

// The tenants the demo, its stories and its browser tests name. A fork that
// swaps in its own list changes these ids (and keeps the shapes described);
// nothing else in the repo spells a tenant out.

/** Where the demo opens: every space, and the full export policy. */
export const DEFAULT_TENANT_ID = 'alderfinch-group'
/** A smaller tenant: Chat only, and a limited export policy (PDF and copy). */
export const LIMITED_TENANT_ID = 'alderfinch-retail'
/** A third tenant, for "some other tenant": Chat and Workflows, and no export at all. */
export const OTHER_TENANT_ID = 'harbor-street'

/** A demo tenant's display name, for the stories and tests that name one. */
export function tenantName(id: string): string {
  const tenant = INITIAL_TENANTS.find((t) => t.id === id)
  if (!tenant) throw new Error(`No demo tenant has the id "${id}"`)
  return tenant.name
}

export const DEFAULT_TENANT_NAME = tenantName(DEFAULT_TENANT_ID)
export const LIMITED_TENANT_NAME = tenantName(LIMITED_TENANT_ID)
export const OTHER_TENANT_NAME = tenantName(OTHER_TENANT_ID)

/** "Chat, Workflows" — the one-line summary under a tenant's name. */
export function describeSpaces(spaces: SpaceId[]): string {
  return SPACE_ORDER.filter((space) => spaces.includes(space))
    .map((space) => SPACE_LABEL[space])
    .join(', ')
}
