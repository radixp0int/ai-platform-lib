import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CopyMenuButton } from './copy-menu-button'

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  })
})
afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

const choices = [
  { label: 'Copy ID', text: 'tnt_1' },
  { label: 'Copy link', hint: 'Opens the page', text: 'https://example.com/tnt_1' },
]
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const pick = (name: RegExp) => fireEvent.click(screen.getByRole('menuitem', { name }))

describe('CopyMenuButton', () => {
  it('copies nothing until a choice is made', () => {
    render(<CopyMenuButton choices={choices} />)
    const button = screen.getByRole('button', { name: 'Copy' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('menuitem')).toHaveLength(2)
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled()
  })

  it('copies the chosen text, closes the menu and says so', () => {
    const onCopied = vi.fn()
    render(<CopyMenuButton choices={choices} onCopied={onCopied} />)
    press('Copy')
    pick(/Copy link/)
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://example.com/tnt_1')
    expect(onCopied).toHaveBeenCalledWith('https://example.com/tnt_1', choices[1])
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Copied')
  })

  it('closes when the button is pressed again', () => {
    render(<CopyMenuButton choices={choices} label="Copy tenant" />)
    press('Copy tenant')
    press('Copy tenant')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('closes on Escape without copying', () => {
    render(<CopyMenuButton choices={choices} />)
    press('Copy')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled()
  })
})
