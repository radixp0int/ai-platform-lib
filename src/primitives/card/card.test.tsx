import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../lib/uiSize'
import { Card } from './card'

beforeEach(() => {
  // jsdom has no pointer capture.
  Element.prototype.setPointerCapture = vi.fn()
})

const card = () => screen.getByRole('region', { name: /./ })

describe('Card', () => {
  it('is a region named by its title', () => {
    render(<Card title="Tenants" />)
    expect(screen.getByRole('region', { name: 'Tenants' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Tenants' })).toBeInTheDocument()
  })

  it('takes another heading level, an eyebrow and a description', () => {
    render(<Card title="Tenants" headingLevel={2} eyebrow="Admin" description="All of them" />)
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
    expect(screen.getByText('Admin')).toBeInTheDocument()
    expect(screen.getByText('All of them')).toBeInTheDocument()
  })

  it('holds its content and a footer, and leaves out what is not given', () => {
    const { container, rerender } = render(
      <Card title="T" footer={<span>Updated today</span>}>
        <p>Body</p>
      </Card>,
    )
    expect(screen.getByText('Body')).toBeInTheDocument()
    expect(screen.getByText('Updated today')).toBeInTheDocument()
    rerender(<Card title="T" />)
    expect(container.querySelector('footer')).toBeNull()
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  it('draws an icon in a tile, warm when it is a warning', () => {
    const { rerender } = render(<Card title="T" icon={<svg data-testid="icon" />} />)
    expect(screen.getByTestId('icon').parentElement).toHaveClass('bg-tint/6')
    rerender(<Card title="T" icon={<svg data-testid="icon" />} iconTone="warning" />)
    expect(screen.getByTestId('icon').parentElement).toHaveClass('bg-caution-surface')
  })

  it('becomes a link when it has an href', () => {
    render(<Card title="Tenants" href="/tenants" />)
    expect(screen.getByRole('link', { name: 'Tenants' })).toHaveAttribute('href', '/tenants')
    expect(card()).toHaveAttribute('data-link')
  })

  it('is a plain surface without an href', () => {
    render(<Card title="Tenants" />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(card()).not.toHaveAttribute('data-link')
  })

  it('tightens in the compact size, and takes a class and attributes', () => {
    const { rerender } = render(<Card title="T" className="mine" data-testid="c" />)
    expect(screen.getByTestId('c')).toHaveClass('mine', 'p-5.5')
    rerender(
      <UiSizeProvider value="compact">
        <Card title="T" data-testid="c" />
      </UiSizeProvider>,
    )
    expect(screen.getByTestId('c')).toHaveClass('p-4')
    expect(screen.getByRole('heading')).toHaveClass('text-[15px]')
  })
})

describe('Card actions', () => {
  const actions = (onSelect = vi.fn()) => [
    { id: 'edit', label: 'Edit', onSelect },
    { id: 'delete', label: 'Delete', onSelect: vi.fn(), disabled: true },
  ]

  it('shows a header action where there is one, and no menu button without actions', () => {
    render(<Card title="T" headerAction={<button type="button">Refresh</button>} />)
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'More card actions' })).not.toBeInTheDocument()
  })

  it('draws no tools at all without either', () => {
    const { container } = render(<Card title="T" />)
    expect(container.querySelector('header')?.querySelectorAll('button')).toHaveLength(0)
  })

  it('opens a menu of actions and closes it again', async () => {
    render(<Card title="T" actions={actions()} />)
    const more = screen.getByRole('button', { name: 'More card actions' })
    expect(more).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(more)
    expect(more).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('group', { name: 'Card actions' })).toBeInTheDocument()
    await userEvent.click(more)
    expect(screen.queryByRole('group', { name: 'Card actions' })).not.toBeInTheDocument()
  })

  it('runs an action, closes the menu and returns focus to its button', async () => {
    const onSelect = vi.fn()
    render(<Card title="T" actions={actions(onSelect)} />)
    const more = screen.getByRole('button', { name: 'More card actions' })
    await userEvent.click(more)
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(more).toHaveFocus()
  })

  it('cannot run a disabled action', async () => {
    render(<Card title="T" actions={actions()} />)
    await userEvent.click(screen.getByRole('button', { name: 'More card actions' }))
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled()
  })

  it('closes on Escape, with focus back on its button', async () => {
    render(<Card title="T" actions={actions()} />)
    const more = screen.getByRole('button', { name: 'More card actions' })
    await userEvent.click(more)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(more).toHaveFocus()
  })

  it('leaves Escape and other keys alone while the menu is shut', async () => {
    const onKeyDown = vi.fn()
    render(<Card title="T" actions={actions()} onKeyDown={onKeyDown} />)
    screen.getByRole('button', { name: 'More card actions' }).focus()
    await userEvent.keyboard('{Escape}a')
    expect(onKeyDown).toHaveBeenCalledTimes(2)
  })

  it('closes when focus leaves the card, and when a press lands outside it', async () => {
    const onBlur = vi.fn()
    render(
      <>
        <Card title="T" actions={actions()} onBlur={onBlur} />
        <button type="button">Elsewhere</button>
      </>,
    )
    const more = screen.getByRole('button', { name: 'More card actions' })
    await userEvent.click(more)
    await userEvent.tab()
    await userEvent.tab()
    expect(onBlur).toHaveBeenCalled()
    await userEvent.click(more)
    expect(screen.getByRole('group')).toBeInTheDocument()
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })

  it('stays open for a press inside the card', async () => {
    render(
      <Card title="T" actions={actions()}>
        <p>Body</p>
      </Card>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'More card actions' }))
    fireEvent.pointerDown(screen.getByText('Body'))
    expect(screen.getByRole('group')).toBeInTheDocument()
  })

  it('takes other names for the button and the menu', async () => {
    render(
      <Card title="T" actions={actions()} actionsLabel="Row options" actionsMenuLabel="Options" />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Row options' }))
    expect(screen.getByRole('group', { name: 'Options' })).toBeInTheDocument()
  })
})

describe('Card dragging', () => {
  const grip = () => screen.getByRole('button', { name: 'Move card' })
  const press = (x: number, y: number, button = 0) =>
    fireEvent.pointerDown(grip(), { button, clientX: x, clientY: y, pointerId: 1 })

  it('has no grip unless it is draggable', () => {
    render(<Card title="T" />)
    expect(screen.queryByRole('button', { name: 'Move card' })).not.toBeInTheDocument()
  })

  it('has a grip that says how to use it', () => {
    render(<Card title="T" draggable onMove={() => {}} />)
    expect(grip()).toHaveAccessibleDescription('Drag to move, or use arrow keys to move 10 pixels.')
  })

  it('takes its own words for the grip and its description', () => {
    render(
      <Card
        title="T"
        draggable
        onMove={() => {}}
        dragLabel="Reorder"
        dragDescription="Hold and drag"
      />,
    )
    expect(screen.getByRole('button', { name: 'Reorder' })).toHaveAccessibleDescription(
      'Hold and drag',
    )
  })

  it('reports each move of the pointer as the distance since the last one', () => {
    const onMoveStart = vi.fn()
    const onMove = vi.fn()
    const onMoveEnd = vi.fn()
    render(
      <Card
        title="T"
        draggable
        onMoveStart={onMoveStart}
        onMove={onMove}
        onMoveEnd={onMoveEnd}
        data-testid="c"
      />,
    )
    press(100, 100)
    expect(onMoveStart).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('c')).toHaveClass('ring-2')
    fireEvent.pointerMove(grip(), { clientX: 110, clientY: 95 })
    fireEvent.pointerMove(grip(), { clientX: 115, clientY: 95 })
    expect(onMove).toHaveBeenNthCalledWith(1, { x: 10, y: -5 })
    expect(onMove).toHaveBeenNthCalledWith(2, { x: 5, y: 0 })
    fireEvent.pointerUp(grip())
    expect(onMoveEnd).toHaveBeenCalledWith(false)
    expect(screen.getByTestId('c')).not.toHaveClass('ring-2')
  })

  it('ignores any button but the main one, and a move that never began', () => {
    const onMoveStart = vi.fn()
    const onMove = vi.fn()
    render(<Card title="T" draggable onMoveStart={onMoveStart} onMove={onMove} />)
    press(0, 0, 2)
    fireEvent.pointerMove(grip(), { clientX: 10, clientY: 10 })
    expect(onMoveStart).not.toHaveBeenCalled()
    expect(onMove).not.toHaveBeenCalled()
  })

  it('works without handlers', () => {
    render(<Card title="T" draggable onMove={() => {}} />)
    press(0, 0)
    fireEvent.pointerMove(grip(), { clientX: 5, clientY: 5 })
    fireEvent.pointerUp(grip())
    expect(grip()).toBeInTheDocument()
  })

  it('ends as cancelled when the pointer is cancelled or lost', () => {
    const onMoveEnd = vi.fn()
    render(<Card title="T" draggable onMove={() => {}} onMoveEnd={onMoveEnd} />)
    press(0, 0)
    fireEvent.pointerCancel(grip())
    expect(onMoveEnd).toHaveBeenLastCalledWith(true)
    press(0, 0)
    fireEvent.lostPointerCapture(grip())
    expect(onMoveEnd).toHaveBeenCalledTimes(2)
    fireEvent.pointerUp(grip())
    expect(onMoveEnd).toHaveBeenCalledTimes(2)
  })

  it('moves by the arrow keys, 10 pixels unless told another step', async () => {
    const onMove = vi.fn()
    const { rerender } = render(<Card title="T" draggable onMove={onMove} />)
    grip().focus()
    await userEvent.keyboard('{ArrowLeft}{ArrowRight}{ArrowUp}{ArrowDown}')
    expect(onMove.mock.calls.map(([d]) => d)).toEqual([
      { x: -10, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: -10 },
      { x: 0, y: 10 },
    ])
    onMove.mockClear()
    rerender(<Card title="T" draggable onMove={onMove} keyboardMoveStep={25} />)
    await userEvent.keyboard('{ArrowRight}')
    expect(onMove).toHaveBeenCalledWith({ x: 25, y: 0 })
  })

  it('leaves other keys alone, and arrow keys without an onMove', async () => {
    const onMove = vi.fn()
    const { rerender } = render(<Card title="T" draggable onMove={onMove} />)
    grip().focus()
    await userEvent.keyboard('a')
    expect(onMove).not.toHaveBeenCalled()
    rerender(<Card title="T" draggable onMove={() => {}} />)
    await userEvent.keyboard('{ArrowDown}')
    expect(grip()).toHaveFocus()
  })

  it('cancels a drag on Escape, and ignores the arrow keys while dragging', () => {
    const onMove = vi.fn()
    const onMoveEnd = vi.fn()
    render(<Card title="T" draggable onMove={onMove} onMoveEnd={onMoveEnd} />)
    press(0, 0)
    fireEvent.keyDown(grip(), { key: 'ArrowRight' })
    expect(onMove).not.toHaveBeenCalled()
    fireEvent.keyDown(grip(), { key: 'Escape' })
    expect(onMoveEnd).toHaveBeenCalledWith(true)
  })
})
