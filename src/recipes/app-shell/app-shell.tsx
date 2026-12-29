import type { Responder } from '../../chat/engine/chatEngine'
import type { ReplySendAction } from '../../chat/engine/types'
import { EXPORT_FORMATS } from '../../chat/components/conversation-export'
import type { TenantExportSettings } from '../settings/export-settings'
import { SlideOver } from '../../components/slide-over'
import { NavigateProvider } from '../../primitives/link'
import { InsightsPage } from '../insights'
import { OverviewPage } from '../overview'
import { AccountButton } from './account-button'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { TasksPage } from './pages/TasksPage'
import { WizardPage } from './pages/WizardPage'
// The platform shell: one top bar and one side menu around every page.
//
// It keeps a path in state, builds that tenant's menu, and renders a sample page — or, when the URL names a
// space the tenant does not have, the page that says so. The atoms it composes
// (TopBar, TenantSwitcher, SideMenu) take data and callbacks and know
// nothing of the router; this file is where routing and the demo's
// fixtures meet them.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SideMenu, SideMenuSlotProvider, matchDestination } from '../../components/side-menu'
import { TenantSwitcher } from '../../components/tenant-switcher'
import { TopBar, TopBarButton } from '../../components/top-bar'
import { buildHomePanel, buildMenu } from '../../fixtures/platform/menu'
import {
  DEFAULT_TENANT_ID,
  INITIAL_TENANTS,
  LIMITED_TENANT_ID,
  SPACE_ORDER,
  describeSpaces,
  type SpaceId,
} from '../../fixtures/platform/tenants'
import { APP_NAME } from '../../fixtures/platform/user'
import { runsFor, tasksFor } from '../../fixtures/platform/work'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { Breadcrumbs } from '../../primitives/breadcrumbs'
import { SideMenuIcon, SlidersIcon, WorkflowIcon, XIcon } from '../../primitives/icons'
import type { NavigateHandler } from '../../primitives/link'
import { ThemeToggle } from '../../primitives/theme-toggle'
import { Toaster } from '../../primitives/toast'
import { IngestionPage } from '../ingestion'
import { SOURCES, type Source } from '../ingestion/ingestion.fixtures'
import { DemoFeaturesProvider, useDemoFeatureState } from '../settings/settings-state'
import {
  DemoSettingsDialog,
  type DemoSettingsCopy,
  type DemoSettingsSection,
} from '../settings/settings-dialog'
import { TenantsPage } from '../tenants'
import { ORGS } from '../tenants/tenants.fixtures'
import { ChatSpace } from '../chat/chat-space'
import { SpaceUnavailablePage } from './pages/SpaceUnavailablePage'
import { WORKFLOWS } from '../workflows/fixtures/workflows'
import { WorkflowsRoute } from '../workflows/workflows-route'
import { WorkflowsFlyout, WorkflowsPanel } from '../../workflows/components/workflows-panel'
import { PlatformContext, type PlatformValue } from './platform-context'
import { PlatformSearchButton } from './platform-search-button'
import { FavoritePages } from './favorite-pages'
import { notificationsFor } from './notifications-data'
import { NotificationsButton, NotificationsPage } from './notifications'

/** How many tenants the switcher lists before "Load more". */
const SWITCHER_PAGE = 6

/** The apps with a place in the rail, in order. The rest are under All apps. */
const RAIL = ['home', 'chat', 'workflows', 'tasks']
/** A run on its canvas. It has a run panel of its own beside the rail, so the app's panel starts folded. */
const RUN_PAGE = /\/workflows\/[^/]+\/runs\//
/** A wizard: no menu at all, a close button, and the tenant shown as a label. */
const WIZARD = /^\/ingestion\/(?:new(?:\/(api))?|edit\/([^/]+))\/?$/

export type SpacePageProps = {
  space: SpaceId
  path: string
  base: string
}
/** The demo shows full, limited and disabled export policies across tenants. */
function demoExports(id: string): TenantExportSettings {
  if (id === DEFAULT_TENANT_ID) return { policy: { enabled: true, formats: EXPORT_FORMATS } }
  if (id === LIMITED_TENANT_ID) return { policy: { enabled: true, formats: ['pdf', 'copy'] } }
  return { policy: { enabled: false, formats: [] } }
}

export type AppShellProps = {
  /** Resolve the active tenant's policy and, for admins only, its update callback. */
  conversationExports?: (tenantId: string) => TenantExportSettings
  initialPath?: string
  /** Whether the app's panel beside the rail starts open. */
  initialPanelOpen?: boolean
  /** Resolve a stable responder for the active tenant's Chat space. */
  chatResponder?: (tenantId: string) => Responder | undefined
  /** Resolve the reply actions disabled for the active tenant. */
  disabledReplySendActions?: (tenantId: string) => readonly ReplySendAction[] | undefined
  renderSpace?: (props: SpacePageProps) => ReactNode
  /** Words for the Settings dialog, its switches and its preview. A field left
   *  out keeps the English. */
  settingsCopy?: Partial<DemoSettingsCopy>
}
export function AppShell({
  initialPath = `/t/${DEFAULT_TENANT_ID}/home`,
  initialPanelOpen = true,
  conversationExports = demoExports,
  chatResponder,
  disabledReplySendActions,
  renderSpace,
  settingsCopy,
}: AppShellProps) {
  const [pathname, navigate] = useState(initialPath)
  const narrow = useMediaQuery('(max-width: 767px)')
  // Owned here so the chat page and the Settings dialog share one copy: the
  // dialog is opened from the top bar, the flags are read by the chat.
  const [settings, setSettings] = useState<DemoSettingsSection | null>(null)
  const tenants = INITIAL_TENANTS
  // The Tenants page's list, kept here so an added tenant is still there on the way back.
  const [orgs, setOrgs] = useState(ORGS)

  const routeTenantId = /^\/t\/([^/]+)/.exec(pathname)?.[1]
  const [lastTenantId, setLastTenantId] = useState(DEFAULT_TENANT_ID)
  const routeTenant = tenants.find((item) => item.id === routeTenantId)
  // `/tenants` sits outside any tenant, so it keeps the chrome of the last one.
  const tenant = routeTenant ?? tenants.find((item) => item.id === lastTenantId) ?? tenants[0]

  useEffect(() => {
    if (!routeTenant) return
    setLastTenantId(routeTenant.id)
  }, [routeTenant])

  const responder = chatResponder?.(tenant.id)
  const demo = useDemoFeatureState(conversationExports(tenant.id), tenant.id, {
    canSteer: !!responder?.steer,
    disabledReplySendActions: disabledReplySendActions?.(tenant.id),
  })
  const base = `/t/${tenant.id}`
  const rest = routeTenantId ? pathname.slice(base.length) : ''
  const [sourcesByTenant, setSourcesByTenant] = useState<Record<string, Source[]>>({})
  const sources = sourcesByTenant[tenant.id] ?? SOURCES
  const updateSources = (update: (all: Source[]) => Source[]) =>
    setSourcesByTenant((all) => ({
      ...all,
      [tenant.id]: update(all[tenant.id] ?? SOURCES),
    }))
  const runs = useMemo(() => runsFor(tenant), [tenant])
  const tasks = useMemo(() => tasksFor(tenant), [tenant])
  const [readNotifications, setReadNotifications] = useState<Set<string>>(() => new Set())
  const notifications = useMemo(
    () =>
      notificationsFor(tenant, tasks, base).map((item) => ({
        ...item,
        unread: item.unread && !readNotifications.has(`${tenant.id}:${item.id}`),
      })),
    [tenant, tasks, base, readNotifications],
  )
  const markNotificationsRead = (ids: string[]) =>
    setReadNotifications((read) => new Set([...read, ...ids.map((id) => `${tenant.id}:${id}`)]))
  const sections = useMemo(() => buildMenu(tenant, tasks.length), [tenant, tasks.length])
  const homeSections = useMemo(() => buildHomePanel(tenant), [tenant])
  // Home's panel lists every area. A page with an app in the rail (Chat,
  // Workflows, Tasks) belongs to that app; the rest — Ingestion, Insights,
  // Tenants — are Home's pages, so opening one keeps Home's panel up with its
  // row marked. The rail's entries go last, so on a tie Chat stays Chat.
  const railSections = useMemo(
    () =>
      sections.map((section) => ({
        ...section,
        items: section.items.filter((item) => RAIL.includes(item.id)),
      })),
    [sections],
  )
  const path = pathname.split('?')[0]
  const addingTenant = path === '/tenants/new'
  const onTenants = path === '/tenants' || addingTenant
  const routed = onTenants || !!routeTenantId
  const active = routed
    ? (matchDestination([...homeSections, ...railSections], path) ??
      matchDestination(sections, path))
    : undefined

  // ── Side menu ────────────────────────────────────────────────────────────
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(initialPanelOpen && !RUN_PAGE.test(initialPath))
  const onRunPage = RUN_PAGE.test(rest)
  const seenRunPage = useRef(onRunPage)
  useEffect(() => {
    if (seenRunPage.current === onRunPage) return
    seenRunPage.current = onRunPage
    setPanelOpen(!onRunPage)
  }, [onRunPage])
  const wizardRoute = WIZARD.exec(rest.split('?')[0])
  const wizard = wizardRoute !== null
  const sourceId = wizardRoute?.[2]
  const docked = !wizard && !narrow
  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  const onNavigate: NavigateHandler = useCallback(
    (href, event) => {
      event.preventDefault()
      navigate(href)
    },
    [navigate],
  )

  // ── Tenant switcher ──────────────────────────────────────────────────────
  const [loaded, setLoaded] = useState(SWITCHER_PAGE)
  const listed = useMemo(
    () => [tenant, ...tenants.filter((item) => item.id !== tenant.id)].slice(0, loaded),
    [tenant, tenants, loaded],
  )
  const switchTo = (id: string) => {
    const target = tenants.find((item) => item.id === id)
    if (!target) return
    // Stay in the same place when the other tenant has it; its Home when not.
    const segment = rest.split('/')[1] ?? ''
    const keep =
      segment === 'tasks' ||
      (SPACE_ORDER.includes(segment as SpaceId) && target.spaces.includes(segment as SpaceId))
    navigate(`/t/${id}/${keep ? segment : 'home'}`)
  }

  // ── Settings ─────────────────────────────────────────────────────────────
  // The drawer shuts first: left open it would take the dialog's Escape.
  const openSettings = useCallback((section: DemoSettingsSection) => {
    setDrawerOpen(false)
    setSettings(section)
  }, [])

  const value: PlatformValue = {
    tenant,
    tenants,
    base,
    runs,
    tasks,
    go: navigate,
    openSettings,
  }

  useEffect(() => {
    if (routeTenantId && !routeTenant) navigate(`${base}/home`)
  }, [routeTenantId, routeTenant, base])
  const space = SPACE_ORDER.find((id) => rest === `/${id}` || rest.startsWith(`/${id}/`))
  const unavailable = space && !tenant.spaces.includes(space) ? space : undefined
  // Where a chat is shown — not its History. What an answer shows is set there.
  const onChatPage = space === 'chat' && !unavailable && rest.split('?')[0] !== '/chat/history'

  // Docked, the rail is always there. Narrow, it opens over the page from here.
  const drawerToggle = (
    <TopBarButton
      aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
      aria-expanded={drawerOpen}
      active={drawerOpen}
      onClick={() => setDrawerOpen((open) => !open)}
    >
      <SideMenuIcon width={20} height={20} />
    </TopBarButton>
  )

  // The panels of the apps that have one. Chat's is filled by the chat page itself.
  const panels = useMemo(
    () => ({
      home: { sections: homeSections },
      ...(tenant.spaces.includes('workflows')
        ? {
            workflows: {
              content: (
                <WorkflowsPanel
                  workflows={runs.length ? WORKFLOWS : []}
                  hrefFor={(id) => `${base}/workflows/${id}`}
                  allHref={`${base}/workflows`}
                  activeId={/^\/workflows\/([^/?]+)/.exec(rest)?.[1]}
                  allCurrent={rest.split('?')[0] === '/workflows'}
                  onNavigate={onNavigate}
                />
              ),
              flyout: (
                <WorkflowsFlyout
                  workflows={runs.length ? WORKFLOWS : []}
                  hrefFor={(id) => `${base}/workflows/${id}`}
                  allHref={`${base}/workflows`}
                  onNavigate={onNavigate}
                />
              ),
            },
          }
        : {}),
      ...(tenant.spaces.includes('chat') ? { chat: { title: 'Chat' } } : {}),
    }),
    [tenant.spaces, base, runs, rest, onNavigate, homeSections],
  )
  const places = [
    ...runs.slice(0, 2).map((run) => ({
      label: `Workflows › ${run.title}`,
      href: `${base}/${run.path}`,
      icon: <WorkflowIcon />,
    })),
  ]
  const menu = (
    <SideMenu
      sections={sections}
      rail={RAIL}
      activeId={active?.id}
      panels={panels}
      appsHeading={tenant.name}
      places={places}
      footLinks={[
        {
          id: 'settings',
          label: 'Settings',
          icon: <SlidersIcon />,
          onSelect: () => openSettings('look'),
        },
      ]}
      panelOpen={panelOpen}
      onPanelOpenChange={setPanelOpen}
      onNavigate={onNavigate}
    />
  )

  return (
    <NavigateProvider value={onNavigate}>
      <DemoFeaturesProvider value={demo}>
        <PlatformContext.Provider value={value}>
          <SideMenuSlotProvider>
            <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink">
              <TopBar
                appName={APP_NAME}
                homeHref={`${base}/home`}
                onNavigate={onNavigate}
                leading={
                  wizard ? (
                    <TopBarButton
                      aria-label="Close and discard this source"
                      onClick={() => navigate(`${base}/ingestion`)}
                    >
                      <XIcon width={20} height={20} />
                    </TopBarButton>
                  ) : narrow ? (
                    drawerToggle
                  ) : undefined
                }
                trailing={
                  <>
                    {!wizard && (
                      <>
                        {/* Keyed by tenant so each starts afresh on a switch; named apart,
                        as siblings may not share a key. */}
                        <PlatformSearchButton
                          key={`search-${tenant.id}`}
                          tenant={tenant}
                          base={base}
                          go={navigate}
                        />
                        {/* The one theme switch for every page under this bar, so
                        no page needs to carry its own. Restyled from the
                        primitive's glass disc to sit among the bar's buttons. */}
                        <ThemeToggle
                          dark={demo.dark}
                          onDarkChange={(next) => demo.setThemeMode(next ? 'dark' : 'light')}
                          storageKey={null}
                          applyToDocument={false}
                          className="!size-11 shrink-0 !rounded-control !border-0 !bg-transparent !text-brand-100 !backdrop-filter-none hover:!bg-white/10 hover:!text-white max-sm:hidden"
                        />
                        <NotificationsButton
                          key={`notifications-${tenant.id}`}
                          items={notifications}
                          onRead={markNotificationsRead}
                          go={navigate}
                          allHref={`${base}/notifications`}
                        />
                      </>
                    )}
                    <AccountButton
                      dark={demo.dark}
                      onDarkChange={(next) => demo.setThemeMode(next ? 'dark' : 'light')}
                      onOpenUserSettings={() => openSettings('look')}
                      onOpenFeatureToggles={onChatPage ? () => openSettings('features') : undefined}
                    />
                  </>
                }
              >
                {wizard ? (
                  <Breadcrumbs
                    tone="inverse"
                    className="px-2 [&>ol]:flex-nowrap"
                    items={[
                      { label: 'Ingestion' },
                      { label: sourceId ? 'Edit source' : 'Add a source' },
                    ]}
                  />
                ) : (
                  <div className="flex min-w-0 items-center self-stretch">
                    <TenantSwitcher
                      compactOnMobile
                      tenants={listed.map((item) => ({
                        id: item.id,
                        name: item.name,
                        initials: item.initials,
                        description:
                          item.status === 'active'
                            ? describeSpaces(item.spaces)
                            : `${item.status === 'pending' ? 'Pending' : 'Suspended'} · ${describeSpaces(item.spaces)}`,
                      }))}
                      activeId={tenant.id}
                      onSelect={switchTo}
                      readOnly={wizard || addingTenant}
                      remaining={tenants.length - listed.length}
                      pageSize={SWITCHER_PAGE}
                      onLoadMore={() => setLoaded((count) => count + SWITCHER_PAGE)}
                      onViewAll={() => navigate('/tenants')}
                      onEditTenant={(id) => navigate(`/tenants?edit=${id}`)}
                    />
                    <FavoritePages
                      key={tenant.id}
                      tenantId={tenant.id}
                      current={{
                        href: pathname,
                        label: rest === '/home' ? 'Overview' : (active?.label ?? 'Page'),
                      }}
                    />
                  </div>
                )}
              </TopBar>

              <div className="relative flex min-h-0 flex-1">
                {docked && menu}
                <SlideOver
                  open={!docked && !wizard && drawerOpen}
                  onOpenChange={setDrawerOpen}
                  label="Menu"
                >
                  {menu}
                </SlideOver>
                {/* The workflow pages were built to fill the viewport (`h-dvh`).
                Under the top bar that is one bar too tall, so here — and only
                here — a full-viewport page is told to fill this box instead.
                Done from the outside so those pages, and their stories, still
                stand on their own. */}
                {/* A `main`, so a page's own `header` is not a second banner. */}
                <main className="relative min-w-0 flex-1 overflow-y-auto [&>.h-dvh]:h-full [&>.min-h-dvh]:min-h-full">
                  {unavailable ? (
                    <SpaceUnavailablePage space={unavailable} />
                  ) : (
                    <Suspense
                      fallback={
                        <div
                          role="status"
                          className="grid h-full place-items-center text-sm text-ink-soft"
                        >
                          Loading…
                        </div>
                      }
                    >
                      {onTenants ? (
                        // `/tenants?q=…` starts with a search, `?details` with the strip open.
                        <TenantsPage
                          orgs={orgs}
                          onOrgsChange={setOrgs}
                          adding={addingTenant}
                          initialQuery={
                            new URLSearchParams(pathname.split('?')[1]).get('q') ?? undefined
                          }
                          defaultDetailsOpen={new URLSearchParams(pathname.split('?')[1]).has(
                            'details',
                          )}
                        />
                      ) : rest === '/home' || !rest ? (
                        <OverviewPage />
                      ) : rest === '/tasks' ? (
                        <TasksPage />
                      ) : rest === '/notifications' ? (
                        <NotificationsPage
                          items={notifications}
                          onRead={markNotificationsRead}
                          go={navigate}
                        />
                      ) : wizard ? (
                        <WizardPage
                          key={path}
                          sourceId={sourceId}
                          initialKind={wizardRoute?.[1] === 'api' ? 'api' : 'upload'}
                          sources={sources}
                          onSave={(source) =>
                            updateSources((all) =>
                              sourceId
                                ? all.map((item) => (item.id === sourceId ? source : item))
                                : [source, ...all],
                            )
                          }
                        />
                      ) : space ? (
                        (renderSpace?.({ space, path: rest, base }) ??
                        (space === 'chat' ? (
                          <ChatSpace path={rest} base={base} responder={responder} />
                        ) : space === 'insights' ? (
                          <InsightsPage base={base} />
                        ) : space === 'workflows' ? (
                          <WorkflowsRoute path={rest} />
                        ) : space === 'ingestion' && rest === '/ingestion' ? (
                          <IngestionPage
                            key={tenant.id}
                            sources={sources}
                            onSourcesChange={updateSources}
                          />
                        ) : (
                          // The rest of Ingestion has no screens yet.
                          <PlaceholderPage title={active?.label ?? 'Ingestion'} addSource />
                        )))
                      ) : (
                        <PlaceholderPage title={active?.label ?? 'Page unavailable'} />
                      )}
                    </Suspense>
                  )}
                </main>
              </div>
            </div>
          </SideMenuSlotProvider>

          {space === 'ingestion' && <Toaster duration={3200} />}
          <DemoSettingsDialog
            open={settings !== null}
            section={settings ?? 'look'}
            onSectionChange={setSettings}
            onClose={() => setSettings(null)}
            features={onChatPage}
            showExports={space === 'chat' && !unavailable}
            copy={settingsCopy}
          />
        </PlatformContext.Provider>
      </DemoFeaturesProvider>
    </NavigateProvider>
  )
}
