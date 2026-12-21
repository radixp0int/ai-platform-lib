import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import { THEME_MODE_KEY } from '../../primitives/theme-toggle'
import { AccountButton } from './account-button'

it('shares the shell theme without rewriting the stored preference', () => {
  localStorage.setItem(THEME_MODE_KEY, 'system')
  const changed = vi.fn()
  function Host() {
    const [dark, setDark] = useState(false)
    return (
      <AccountButton
        onOpenUserSettings={() => {}}
        dark={dark}
        onDarkChange={(next) => {
          changed(next)
          setDark(next)
        }}
      />
    )
  }
  render(<Host />)
  fireEvent.click(screen.getByRole('button', { name: /^Account:/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
  expect(changed).toHaveBeenCalledWith(true)
  expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument()
  expect(localStorage.getItem(THEME_MODE_KEY)).toBe('system')
})
