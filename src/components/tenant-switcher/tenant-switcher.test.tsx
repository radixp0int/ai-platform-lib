import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TenantSwitcher } from './tenant-switcher'
import type { TenantSwitcherProps } from './types'

const tenants = [
  { id: 'acme', name: 'Acme Holdings', initials: 'AH', description: 'Production' },
  { id: 'globex', name: 'Globex', initials: 'GX' },
  { id: 'initech', name: 'Initech', initials: 'IN', description: 'Staging' },
]

function setup(props: Partial<TenantSwitcherProps> = {}) {
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  const onSelect = vi.fn()
  render(<TenantSwitcher tenants={tenants} currentId="acme" onSelect={onSelect} {...props} />)
  return { user, onSelect }
}

const trigger = () => screen.getByRole('button', { name: /Switch tenant/ })
const panel = () => screen.getByRole('dialog')
const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(trigger())
  return panel()
}

describe('TenantSwitcher', () => {
  describe('the button', () => {
    it('names the current tenant, and is closed until pressed', () => {
      setup()
      expect(trigger()).toHaveAccessibleName('Switch tenant. Current tenant: Acme Holdings')
      expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog')
      expect(trigger()).toHaveAttribute('aria-expanded', 'false')
      expect(screen.getByText('AH')).toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('asks to choose when the current tenant is not in the list', () => {
      setup({ currentId: 'nobody' })
      expect(trigger()).toHaveAccessibleName('Switch tenant. Current tenant: none')
      expect(screen.getByText('Choose a tenant')).toBeInTheDocument()
      expect(screen.getByText('–')).toBeInTheDocument()
    })

    it('opens and closes the list', async () => {
      const { user } = setup()
      await open(user)
      expect(trigger()).toHaveAttribute('aria-expanded', 'true')
      await user.click(trigger())
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('closes with Escape', async () => {
      const { user } = setup()
      await open(user)
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('takes a class', () => {
      setup({ className: 'mine' })
      expect(trigger()).toHaveClass('mine')
    })
  })

  describe('read only', () => {
    it('shows the current tenant and no way to change it', () => {
      setup({ readOnly: true })
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      expect(screen.getByLabelText('Tenant: Acme Holdings')).toHaveTextContent('Acme Holdings')
    })

    it('says none when there is no current tenant', () => {
      setup({ readOnly: true, currentId: 'nobody', className: 'mine' })
      expect(screen.getByLabelText('Tenant: none')).toHaveClass('mine')
    })
  })

  describe('the list', () => {
    it('lists every tenant with its description, marking the current one', async () => {
      const { user } = setup()
      const list = within(await open(user))
      expect(list.getAllByRole('listitem')).toHaveLength(3)
      expect(list.getByText('Production')).toBeInTheDocument()
      expect(list.getByText('Staging')).toBeInTheDocument()
      expect(list.getByRole('button', { name: /Acme Holdings/ })).toHaveAttribute(
        'aria-current',
        'true',
      )
      expect(list.getByRole('button', { name: /Globex/ })).not.toHaveAttribute('aria-current')
      expect(list.getByText('Current tenant')).toHaveClass('sr-only')
    })

    it('selects another tenant and closes', async () => {
      const { user, onSelect } = setup()
      await open(user)
      await user.click(within(panel()).getByRole('button', { name: /Globex/ }))
      expect(onSelect).toHaveBeenCalledExactlyOnceWith('globex')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('closes without selecting when the current tenant is chosen again', async () => {
      const { user, onSelect } = setup()
      await open(user)
      await user.click(within(panel()).getByRole('button', { name: /Acme Holdings/ }))
      expect(onSelect).not.toHaveBeenCalled()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  describe('searching', () => {
    it('narrows the list as you type, ignoring case', async () => {
      const { user } = setup()
      await open(user)
      await user.type(screen.getByRole('textbox', { name: 'Find a tenant' }), 'GLO')
      const items = within(panel()).getAllByRole('listitem')
      expect(items).toHaveLength(1)
      expect(items[0]).toHaveTextContent('Globex')
    })

    it('says nothing matched, and points to more when there is more', async () => {
      const { user } = setup({ remaining: 5 })
      await open(user)
      await user.type(screen.getByRole('textbox', { name: 'Find a tenant' }), 'zzz')
      expect(
        screen.getByText('No loaded tenant matches “zzz”. Load more, or open the full list.'),
      ).toBeInTheDocument()
    })

    it('says only that nothing matched when there is no more', async () => {
      const { user } = setup()
      await open(user)
      await user.type(screen.getByRole('textbox', { name: 'Find a tenant' }), 'zzz')
      expect(screen.getByText('No loaded tenant matches “zzz”.')).toBeInTheDocument()
    })

    it('starts again from the full list each time it opens', async () => {
      const { user } = setup()
      await open(user)
      await user.type(screen.getByRole('textbox', { name: 'Find a tenant' }), 'glo')
      await user.keyboard('{Escape}')
      await open(user)
      expect(screen.getByRole('textbox', { name: 'Find a tenant' })).toHaveValue('')
      expect(within(panel()).getAllByRole('listitem')).toHaveLength(3)
    })
  })

  describe('more tenants than were loaded', () => {
    it('counts what is loaded against the total, and offers a page more', async () => {
      const { user } = setup({ remaining: 25, pageSize: 10, onLoadMore: vi.fn() })
      await open(user)
      expect(screen.getByText('3 of 28')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Load 10 more' })).toBeInTheDocument()
      expect(screen.getByText('25 more. Searching is usually quicker.')).toBeInTheDocument()
    })

    it('offers only what is left when that is less than a page', async () => {
      const { user } = setup({ remaining: 4, pageSize: 10, onLoadMore: vi.fn() })
      await open(user)
      expect(screen.getByRole('button', { name: 'Load 4 more' })).toBeInTheDocument()
    })

    it('asks for the next page', async () => {
      const onLoadMore = vi.fn()
      const { user } = setup({ remaining: 25, onLoadMore })
      await open(user)
      await user.click(screen.getByRole('button', { name: 'Load 10 more' }))
      expect(onLoadMore).toHaveBeenCalledTimes(1)
      // Loading more is not leaving: the list stays open.
      expect(panel()).toBeInTheDocument()
    })

    it('hides the count and the button while searching, and without a handler or a remainder', async () => {
      const { user } = setup({ remaining: 25, onLoadMore: vi.fn() })
      await open(user)
      await user.type(screen.getByRole('textbox', { name: 'Find a tenant' }), 'glo')
      expect(screen.queryByText(/of 28/)).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Load/ })).not.toBeInTheDocument()
    })

    it('draws no load button without a handler', async () => {
      const { user } = setup({ remaining: 25 })
      await open(user)
      expect(screen.queryByRole('button', { name: /Load/ })).not.toBeInTheDocument()
    })
  })

  describe('the optional actions', () => {
    it('draws none unless asked', async () => {
      const { user } = setup()
      await open(user)
      expect(screen.queryByRole('button', { name: /Edit/ })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'View all tenants' })).not.toBeInTheDocument()
    })

    it('edits a tenant other than the current one, and closes', async () => {
      const onEditTenant = vi.fn()
      const { user } = setup({ onEditTenant })
      await open(user)
      expect(screen.queryByRole('button', { name: 'Edit Acme Holdings' })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Edit Initech' }))
      expect(onEditTenant).toHaveBeenCalledExactlyOnceWith('initech')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('opens the full list, and closes', async () => {
      const onViewAll = vi.fn()
      const { user } = setup({ onViewAll })
      await open(user)
      await user.click(screen.getByRole('button', { name: 'View all tenants' }))
      expect(onViewAll).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('replaces its words with the labels it is given', async () => {
    const { user } = setup({
      labels: { title: 'Workspaces', viewAll: 'See everything', trigger: (n) => `Now in ${n}` },
      onViewAll: vi.fn(),
    })
    await user.click(screen.getByRole('button', { name: 'Now in Acme Holdings' }))
    expect(screen.getByText('Workspaces')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'See everything' })).toBeInTheDocument()
  })
})
