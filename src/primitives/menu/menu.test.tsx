import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Menu, MenuSeparator } from './menu'
import { MenuItem } from './menu-item/menu-item'

const menu = (props: Partial<Parameters<typeof Menu>[0]> = {}) => (
  <Menu aria-label="Actions" {...props}>
    <MenuItem label="Rename" onSelect={() => {}} />
    <MenuItem label="Archive" onSelect={() => {}} />
    <MenuItem label="Locked" onSelect={() => {}} disabled />
    <MenuSeparator />
    <MenuItem label="Delete" onSelect={() => {}} />
  </Menu>
)
const item = (name: string) => screen.getByRole('menuitem', { name })

describe('Menu keys', () => {
  it('is a menu named by its label', () => {
    render(menu())
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.getByRole('separator')).toBeInTheDocument()
  })

  it('moves down and up between items, wrapping at the ends', async () => {
    render(menu())
    item('Rename').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(item('Archive')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(item('Delete')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(item('Rename')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    expect(item('Delete')).toHaveFocus()
  })

  it('jumps to the first and last with Home and End', async () => {
    render(menu())
    item('Archive').focus()
    await userEvent.keyboard('{End}')
    expect(item('Delete')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(item('Rename')).toHaveFocus()
  })

  it('passes over a disabled item', async () => {
    render(menu())
    item('Archive').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(item('Delete')).toHaveFocus()
  })

  it('leaves other keys alone', async () => {
    const onKeyDown = vi.fn()
    render(menu({ onKeyDown }))
    item('Rename').focus()
    await userEvent.keyboard('a')
    expect(item('Rename')).toHaveFocus()
    expect(onKeyDown).toHaveBeenCalledTimes(1)
  })

  it('lets the host take a key first', async () => {
    render(menu({ onKeyDown: (e) => e.preventDefault() }))
    item('Rename').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(item('Rename')).toHaveFocus()
  })

  it('has nothing to move to when it holds no items', async () => {
    render(
      <Menu aria-label="Empty" tabIndex={0}>
        {null}
      </Menu>,
    )
    screen.getByRole('menu').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menu')).toHaveFocus()
  })

  it('takes a class', () => {
    render(menu({ className: 'mine' }))
    expect(screen.getByRole('menu')).toHaveClass('mine')
  })

  it('gives a separator a class too', () => {
    render(<MenuSeparator className="gap" />)
    expect(screen.getByRole('separator')).toHaveClass('gap')
  })
})

describe('MenuItem', () => {
  it('runs onSelect when chosen', async () => {
    const onSelect = vi.fn()
    render(<MenuItem label="Rename" onSelect={onSelect} />)
    await userEvent.click(item('Rename'))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('shows a glyph, a hint and a trailing part when given them', () => {
    render(
      <MenuItem
        label="Share"
        hint="Anyone with the link"
        icon={<svg data-testid="glyph" />}
        trailing={<kbd>⌘S</kbd>}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByTestId('glyph')).toBeInTheDocument()
    expect(screen.getByText('Anyone with the link')).toBeInTheDocument()
    expect(screen.getByText('⌘S')).toBeInTheDocument()
  })

  it('leaves out what it is not given', () => {
    render(<MenuItem label="Share" onSelect={() => {}} />)
    expect(item('Share').querySelectorAll('svg')).toHaveLength(0)
    expect(item('Share').textContent).toBe('Share')
  })

  it('cannot be chosen when disabled', async () => {
    const onSelect = vi.fn()
    render(<MenuItem label="Locked" onSelect={onSelect} disabled />)
    await userEvent.click(item('Locked'))
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('has a danger tone for the label and the glyph', () => {
    const { rerender } = render(
      <MenuItem label="Delete" icon={<svg data-testid="glyph" />} onSelect={() => {}} />,
    )
    expect(screen.getByText('Delete')).toHaveClass('text-ink-strong')
    rerender(
      <MenuItem
        label="Delete"
        tone="danger"
        icon={<svg data-testid="glyph" />}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByText('Delete')).toHaveClass('text-danger-fg')
    expect(screen.getByTestId('glyph').parentElement).toHaveClass('text-danger-fg')
  })

  it('takes a class', () => {
    render(<MenuItem label="Share" onSelect={() => {}} className="mine" />)
    expect(item('Share')).toHaveClass('mine')
  })
})

describe('MenuItem as one choice of several', () => {
  it('reads as checked or not, and the arrow keys move through the choices', async () => {
    render(
      <Menu aria-label="Show">
        <MenuItem label="All" checked onSelect={() => {}} />
        <MenuItem label="Used" checked={false} onSelect={() => {}} />
      </Menu>,
    )
    const all = screen.getByRole('menuitemradio', { name: 'All' })
    const used = screen.getByRole('menuitemradio', { name: 'Used' })
    expect(all).toBeChecked()
    expect(used).not.toBeChecked()
    all.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(used).toHaveFocus()
  })
})

describe('Menu in a shadow root', () => {
  it('steps on from the focused item, as it does on the page', () => {
    const host = document.body.appendChild(document.createElement('div'))
    const shadow = host.attachShadow({ mode: 'open' })
    const container = shadow.appendChild(document.createElement('div'))
    const { unmount } = render(menu(), { container, baseElement: host })
    const [, archive, , remove] = [...shadow.querySelectorAll('button')]
    archive.focus()
    fireEvent.keyDown(archive, { key: 'ArrowDown' })
    expect(shadow.activeElement).toBe(remove)
    unmount()
    host.remove()
  })
})
