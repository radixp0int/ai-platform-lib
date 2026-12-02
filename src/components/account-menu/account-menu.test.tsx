import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AccountMenu } from './account-menu'
describe('AccountMenu', () => {
  it.each(['row', 'avatar'] as const)(
    'opens %s account actions and closes before executing them',
    (trigger) => {
      const onSelect = vi.fn()
      render(
        <AccountMenu
          trigger={trigger}
          user={{ name: 'Dana', initials: 'DW', detail: 'dana@example.test' }}
          items={[{ id: 'settings', label: 'Settings', hint: 'Profile', onSelect }]}
          footer={<span>Tenant account</span>}
          collapsed
        />,
      )
      const button = screen.getByRole('button', { name: 'Account: Dana' })
      fireEvent.click(button)
      expect(screen.getByRole('dialog', { name: 'Account' })).toBeInTheDocument()
      fireEvent.click(screen.getByRole('menuitem', { name: /Settings/ }))
      expect(onSelect).toHaveBeenCalledOnce()
      expect(button).toHaveAttribute('aria-expanded', 'false')
    },
  )
  it('uses custom labels and can be dismissed without choosing an action', () => {
    render(
      <AccountMenu
        trigger="row"
        user={{ name: 'Dana', initials: 'DW' }}
        caption="Owner"
        items={[]}
        label="Profile"
        triggerLabel="Manage profile"
      />,
    )
    expect(screen.getByText('Owner')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Manage profile' }))
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Profile' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
