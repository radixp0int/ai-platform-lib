import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { NavigateHandler } from '../../primitives/link'
import { TopBar } from './top-bar'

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
})
