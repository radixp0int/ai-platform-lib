import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FavoritePages } from './favorite-pages'

const home = { href: '/t/one/home', label: 'Overview' }
const ingestion = { href: '/t/one/ingestion', label: 'Ingestion' }
const insights = { href: '/t/one/insights', label: 'Insights' }
const menu = () => within(screen.getByRole('dialog', { name: 'Favorite pages' }))

beforeEach(() => localStorage.clear())

describe('favorite pages', () => {
  it('enforces the two-page limit and allows replacing a favorite without losing the other', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const { rerender } = render(<FavoritePages tenantId="one" current={home} />)
    await user.click(screen.getByRole('button', { name: 'Favorite pages' }))
    await user.click(menu().getByRole('button', { name: 'Add Overview' }))
    rerender(<FavoritePages tenantId="one" current={ingestion} />)
    await user.click(screen.getByRole('button', { name: 'Favorite pages' }))
    await user.click(menu().getByRole('button', { name: 'Add Ingestion' }))
    rerender(<FavoritePages tenantId="one" current={insights} />)
    await user.click(screen.getByRole('button', { name: 'Favorite pages' }))
    expect(menu().getByRole('button', { name: 'Add Insights' })).toBeDisabled()
    await user.click(menu().getByRole('button', { name: 'Remove Ingestion from favorites' }))
    await user.click(menu().getByRole('button', { name: 'Add Insights' }))
    const links = within(screen.getByRole('navigation', { name: 'Favorite pages' }))
    expect(links.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      home.href,
      insights.href,
    ])
    expect(links.getByRole('link', { name: 'Insights' })).toHaveAttribute('aria-current', 'page')
  })

  it('restores favorites after remounting and keeps tenants separate', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const first = render(<FavoritePages tenantId="one" current={home} />)
    await user.click(screen.getByRole('button', { name: 'Favorite pages' }))
    await user.click(menu().getByRole('button', { name: 'Add Overview' }))
    first.unmount()
    const restored = render(<FavoritePages tenantId="one" current={home} />)
    expect(screen.getByRole('navigation', { name: 'Favorite pages' })).toContainElement(
      screen.getByRole('link', { name: 'Overview' }),
    )
    restored.unmount()
    render(<FavoritePages tenantId="two" current={{ href: '/t/two/home', label: 'Overview' }} />)
    expect(screen.queryByRole('navigation', { name: 'Favorite pages' })).not.toBeInTheDocument()
  })

  it('filters invalid and cross-tenant stored URLs, deduplicates, and caps restored favorites', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(
      JSON.stringify([
        { href: 'https://example.com', label: 'External' },
        { href: '/t/two/home', label: 'Other tenant' },
        home,
        home,
        ingestion,
        insights,
      ]),
    )
    render(<FavoritePages tenantId="one" current={home} />)
    const links = within(screen.getByRole('navigation', { name: 'Favorite pages' })).getAllByRole(
      'link',
    )
    expect(links.map((link) => link.getAttribute('href'))).toEqual([home.href, ingestion.href])
  })

  it('still works in memory when browser storage fails', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<FavoritePages tenantId="one" current={home} />)
    await user.click(screen.getByRole('button', { name: 'Favorite pages' }))
    await user.click(menu().getByRole('button', { name: 'Add Overview' }))
    expect(screen.getByRole('navigation', { name: 'Favorite pages' })).toHaveTextContent('Overview')
    await user.click(menu().getByRole('button', { name: 'Remove Overview' }))
    expect(screen.queryByRole('navigation', { name: 'Favorite pages' })).not.toBeInTheDocument()
  })
})
