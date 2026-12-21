import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { NavigateHandler } from '../../primitives/link'
import { TopBar } from './top-bar'
import type { TopBarProps } from './types'

describe('TopBar', () => {
  it('routes the named home link and keeps favorites and utility actions accessible', async () => {
    const onNavigate = vi.fn<NavigateHandler>((_href, event) => event.preventDefault())
    const onSearch = vi.fn()
    const onNotifications = vi.fn()
    render(
      <TopBar
        appName="Platform"
        homeHref="/tenant/acme"
        onNavigate={onNavigate}
        leading={<button>Menu</button>}
        trailing={
          <>
            <button onClick={onSearch}>Search</button>
            <button onClick={onNotifications}>Notifications</button>
          </>
        }
      >
        <nav aria-label="Favorites">
          <a href="/tenant/acme/chat">Chat</a>
        </nav>
      </TopBar>,
    )
    const bar = screen.getByRole('banner')
    const home = within(bar).getByRole('link', { name: 'Platform, go to Home' })
    expect(home).toHaveAttribute('href', '/tenant/acme')
    expect(
      within(screen.getByRole('navigation', { name: 'Favorites' })).getByRole('link', {
        name: 'Chat',
      }),
    ).toHaveAttribute('href', '/tenant/acme/chat')
    await userEvent.click(home)
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    await userEvent.click(screen.getByRole('button', { name: 'Notifications' }))
    expect(onNavigate).toHaveBeenCalledWith('/tenant/acme', expect.anything())
    expect(onSearch).toHaveBeenCalledOnce()
    expect(onNotifications).toHaveBeenCalledOnce()
  })

  const base = { appName: 'Acme', homeHref: '/', leading: <button>Menu</button>, trailing: null }

  it.each([
    ['local', 'Local'],
    ['rnd', 'RND'],
    ['uat', 'UAT'],
    ['qa', 'QA'],
  ] as const)('names the %s environment beside the logo', (environment, name) => {
    render(<TopBar {...base} environment={environment} />)
    const badge = screen.getByText(name).closest('[data-environment]')!
    expect(badge).toHaveAttribute('data-environment', environment)
    // Said in words, not only by its dot, and the home link keeps its own name.
    expect(badge).toHaveTextContent(`Environment: ${name}`)
    expect(screen.getByRole('link', { name: 'Acme, go to Home' })).toBeInTheDocument()
  })

  it('draws nothing for production, or when no environment is given', () => {
    const { rerender, container } = render(<TopBar {...base} environment="prod" />)
    expect(container.querySelector('[data-environment]')).toBeNull()
    rerender(<TopBar {...base} />)
    expect(container.querySelector('[data-environment]')).toBeNull()
  })

  it('draws the favorites as tabs with their manager, and pins from it', async () => {
    const onPagesChange = vi.fn()
    const chat = { id: 'chat', label: 'Chat', href: '/chat' }
    const runs = { id: 'runs', label: 'Runs', href: '/runs' }
    render(
      <TopBar
        {...base}
        favorites={{ pages: [chat], activeId: 'chat', current: runs, onPagesChange }}
      />,
    )
    const tabs = screen.getByRole('navigation', { name: 'Pinned pages' })
    expect(within(tabs).getByRole('link', { name: 'Chat' })).toHaveAttribute('aria-current', 'page')
    await userEvent.click(screen.getByRole('button', { name: /Manage pinned pages/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Pin Runs' }))
    expect(onPagesChange).toHaveBeenCalledWith([chat, runs])
  })

  it('has no favorites or search unless it is given them', () => {
    render(<TopBar {...base} />)
    expect(screen.queryByRole('navigation', { name: 'Pinned pages' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /pinned pages/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Search pages' })).not.toBeInTheDocument()
  })

  function Searching(props: Partial<TopBarProps['search']> & { onPick?: () => void }) {
    const [query, onQueryChange] = useState('')
    const { onPick = () => {}, ...rest } = props
    const items = [{ id: 'chat', label: 'Chat', onSelect: onPick }].filter((item) =>
      item.label.toLowerCase().includes(query.toLowerCase()),
    )
    return (
      <TopBar
        {...base}
        search={{
          query,
          onQueryChange,
          groups: items.length ? [{ id: 'pages', label: 'Pages', items }] : [],
          ...rest,
        }}
      />
    )
  }

  it('opens the search from its button and the shortcut, and closes it on a pick', async () => {
    const onPick = vi.fn()
    const onClose = vi.fn()
    render(<Searching onPick={onPick} onClose={onClose} />)
    const button = screen.getByRole('button', { name: 'Search pages' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.keyboard('{Control>}k{/Control}')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(screen.getByRole('option', { name: 'Chat' }))
    expect(onPick).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('says when nothing matches, and takes its own wording and shortcut', async () => {
    render(<Searching label="Find" shortcut="/" empty={(typed) => `Nothing for ${typed}`} />)
    expect(screen.getByRole('button', { name: 'Find' })).toHaveAttribute('aria-keyshortcuts', '/')
    await userEvent.keyboard('/')
    await userEvent.type(screen.getByRole('combobox'), 'zz')
    expect(screen.getByText('Nothing for zz')).toBeInTheDocument()
  })

  it.each([
    ['suggestions are showing', ''],
    ['nothing matches', 'zz'],
  ])('closes the search on one press of Escape when %s', async (_, typed) => {
    const onClose = vi.fn()
    render(<Searching onClose={onClose} />)
    const button = screen.getByRole('button', { name: 'Search pages' })
    await userEvent.click(button)
    const field = screen.getByRole('combobox')
    await waitFor(() => expect(field).toHaveFocus())
    if (typed) await userEvent.type(field, typed)
    else expect(screen.getByRole('listbox')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onClose).toHaveBeenCalledOnce()
    expect(button).toHaveFocus()
  })

  it('has no search shortcut when told not to', async () => {
    render(<Searching shortcut={null} />)
    await userEvent.keyboard('{Control>}k{/Control}')
    expect(screen.getByRole('button', { name: 'Search pages' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
