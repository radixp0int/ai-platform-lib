import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Breadcrumbs } from '../../primitives/breadcrumbs'
import { BellIcon, SideMenuIcon } from '../../primitives/icons'
import type { OmniboxGroup } from '../omnibox'
import type { PinnedPage } from '../pinned-pages'
import { TopBar } from './top-bar'
import { TopBarButton } from './top-bar-button'
import type { TopBarEnvironment, TopBarProps } from './types'

const PAGES: PinnedPage[] = [
  { id: 'chat', label: 'Chat', href: '#chat' },
  { id: 'tasks', label: 'Tasks', href: '#tasks' },
  { id: 'runs', label: 'Runs', href: '#runs', context: 'Workflows' },
  { id: 'insights', label: 'Insights', href: '#insights' },
]

const ALL: OmniboxGroup[] = [
  {
    id: 'pages',
    label: 'Pages',
    items: PAGES.map((page) => ({ id: page.id, label: page.label, onSelect: () => {} })),
  },
]

/** Search that filters `ALL` by what was typed, the way a host would. */
function useSearch() {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const groups = ALL.map((group) => ({
    ...group,
    items: group.items.filter((item) => String(item.label).toLowerCase().includes(needle)),
  })).filter((group) => group.items.length > 0)
  return { query, onQueryChange: setQuery, groups }
}

/** Favorites that pin and unpin in place, with `chat` the page being viewed. */
function Bar(props: TopBarProps & { withFavorites?: boolean; withSearch?: boolean }) {
  const { withFavorites, withSearch, ...bar } = props
  const [pinned, setPinned] = useState(PAGES.slice(0, 2))
  const search = useSearch()
  return (
    <TopBar
      {...bar}
      favorites={
        withFavorites
          ? { pages: pinned, activeId: 'chat', current: PAGES[0], onPagesChange: setPinned }
          : undefined
      }
      search={withSearch ? search : undefined}
    />
  )
}

const meta = {
  title: 'Components/Top bar',
  component: TopBar,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  args: {
    appName: 'Acme',
    homeHref: '#home',
    leading: (
      <TopBarButton aria-label="Toggle menu">
        <SideMenuIcon />
      </TopBarButton>
    ),
    trailing: (
      <TopBarButton aria-label="Notifications">
        <BellIcon />
      </TopBarButton>
    ),
  },
  render: (args) => <Bar {...args} />,
} satisfies Meta<typeof TopBar>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}

/** The user's favorite pages, as tabs after the logo, with the manager that pins and unpins them. */
export const WithFavorites: Story = {
  render: (args) => <Bar {...args} withFavorites />,
}

/** A search button at the right with ⌘K / Ctrl+K to open it. Left out, there is no button and no shortcut. */
export const WithSearch: Story = {
  render: (args) => <Bar {...args} withSearch />,
}

/**
 * Named beside the logo for every environment but production: a hairline
 * outline, small capitals and a dot. It is a label, not an alert, so it never
 * competes with the bar's controls — and it is never drawn for `prod`.
 */
export const Environments: Story = {
  render: (args) => (
    <div className="flex flex-col gap-px bg-canvas">
      {(['local', 'rnd', 'uat', 'qa', 'prod'] as TopBarEnvironment[]).map((environment) => (
        <Bar key={environment} {...args} environment={environment} withFavorites withSearch />
      ))}
    </div>
  ),
}

export const Uat: Story = {
  args: { environment: 'uat' },
  render: (args) => <Bar {...args} withFavorites withSearch />,
}

/** Production draws nothing, so the bar looks exactly as it always has. */
export const Production: Story = {
  args: { environment: 'prod' },
  render: (args) => <Bar {...args} withFavorites withSearch />,
}

/**
 * On a phone the logo folds to its mark, the favorites fold into the pin
 * button (its manager lists them as links) and the environment label stays.
 */
export const Compact: Story = {
  args: { environment: 'qa' },
  globals: { viewport: { value: 'mobile2', isRotated: false } },
  render: (args) => <Bar {...args} withFavorites withSearch />,
}

/** A focused flow: the toggle becomes a close button, the tabs become a title,
 *  and the right-hand cluster shrinks to what the flow needs. */
export const FocusedFlow: Story = {
  args: {
    leading: (
      <TopBarButton aria-label="Close and discard this source">
        <span aria-hidden className="text-xl leading-none">
          ×
        </span>
      </TopBarButton>
    ),
    children: (
      <Breadcrumbs
        tone="inverse"
        className="px-2 [&>ol]:flex-nowrap"
        items={[{ label: 'Ingestion' }, { label: 'Add a source' }]}
      />
    ),
    trailing: (
      <span className="flex h-11 items-center rounded-control border border-white/20 px-3.5 text-sm font-bold">
        Alderfinch Group
      </span>
    ),
  },
}

/** A control whose menu is open is drawn pressed. */
export const WithAnActiveControl: Story = {
  args: {
    leading: (
      <TopBarButton aria-label="Close menu" aria-expanded active>
        <SideMenuIcon />
      </TopBarButton>
    ),
  },
}
