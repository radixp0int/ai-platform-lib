import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SideDialog } from './side-dialog'

// jsdom has no modal dialog: stand-ins that keep `open` honest.
let showModal: ReturnType<typeof vi.fn>
let close: ReturnType<typeof vi.fn>

beforeEach(() => {
  showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  })
  HTMLDialogElement.prototype.showModal = showModal as unknown as () => void
  HTMLDialogElement.prototype.close = close as unknown as () => void
})

afterEach(() => vi.restoreAllMocks())

const dialog = (container: HTMLElement) => container.querySelector('dialog')!

describe('SideDialog', () => {
  it('does not close when a dialog nested in it does', () => {
    const onOpenChange = vi.fn()
    render(
      <SideDialog open onOpenChange={onOpenChange} title="Filters">
        <dialog data-testid="inner" />
      </SideDialog>,
    )
    fireEvent(screen.getByTestId('inner'), new Event('close'))
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('is a dialog named by its title, with its content', () => {
    const { container } = render(
      <SideDialog open onOpenChange={vi.fn()} title="Filters">
        <p>The filters</p>
      </SideDialog>,
    )
    expect(dialog(container)).toHaveAttribute('aria-labelledby', screen.getByRole('heading').id)
    expect(screen.getByRole('heading', { name: 'Filters', hidden: true })).toBeInTheDocument()
    expect(screen.getByText('The filters')).toBeInTheDocument()
  })

  it('shows a description and a footer only when it has them', () => {
    const { rerender, container } = render(
      <SideDialog open onOpenChange={vi.fn()} title="Filters">
        x
      </SideDialog>,
    )
    expect(container.querySelector('header p')).toBeNull()
    expect(container.querySelector('footer')).toBeNull()
    rerender(
      <SideDialog
        open
        onOpenChange={vi.fn()}
        title="Filters"
        description="Narrow the list"
        footer={<button type="button">Done</button>}
      >
        x
      </SideDialog>,
    )
    expect(screen.getByText('Narrow the list')).toBeInTheDocument()
    expect(container.querySelector('footer')).toHaveTextContent('Done')
  })

  it('names its close button for the title, or as it is told', () => {
    const { rerender } = render(
      <SideDialog open onOpenChange={vi.fn()} title="Filters">
        x
      </SideDialog>,
    )
    expect(screen.getByRole('button', { name: 'Close filters', hidden: true })).toBeInTheDocument()
    rerender(
      <SideDialog open onOpenChange={vi.fn()} title="Filters" closeLabel="Dismiss">
        x
      </SideDialog>,
    )
    expect(screen.getByRole('button', { name: 'Dismiss', hidden: true })).toBeInTheDocument()
  })

  it('sizes its panel, in a length or in pixels, and takes a class', () => {
    const { container, rerender } = render(
      <SideDialog open onOpenChange={vi.fn()} title="T" className="extra">
        x
      </SideDialog>,
    )
    const panel = () => dialog(container).firstElementChild as HTMLElement
    expect(panel().style.width).toBe('26rem')
    expect(panel()).toHaveClass('extra')
    rerender(
      <SideDialog open onOpenChange={vi.fn()} title="T" width={480}>
        x
      </SideDialog>,
    )
    expect(panel().style.width).toBe('480px')
  })

  it('opens and closes the native dialog as `open` changes, and only when it has to', () => {
    const { rerender } = render(
      <SideDialog open={false} onOpenChange={vi.fn()} title="T">
        x
      </SideDialog>,
    )
    // Already shut: nothing to close.
    expect(close).not.toHaveBeenCalled()
    rerender(
      <SideDialog open onOpenChange={vi.fn()} title="T">
        x
      </SideDialog>,
    )
    expect(showModal).toHaveBeenCalledTimes(1)
    rerender(
      <SideDialog open onOpenChange={vi.fn()} title="T" description="d">
        x
      </SideDialog>,
    )
    // Already open: not opened again.
    expect(showModal).toHaveBeenCalledTimes(1)
    rerender(
      <SideDialog open={false} onOpenChange={vi.fn()} title="T">
        x
      </SideDialog>,
    )
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('asks to close from its button, its backdrop and the native close, but not from its content', async () => {
    const onClose = vi.fn()
    const { container } = render(
      <SideDialog open onOpenChange={onClose} title="Filters">
        <p>inside</p>
      </SideDialog>,
    )
    await userEvent.click(screen.getByText('inside'))
    expect(onClose).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Close filters', hidden: true }))
    expect(onClose).toHaveBeenCalledTimes(1)
    // A click on the dialog itself is a click on its backdrop.
    fireEvent.click(dialog(container))
    expect(onClose).toHaveBeenCalledTimes(2)
    fireEvent(dialog(container), new Event('close'))
    expect(onClose).toHaveBeenCalledTimes(3)
  })
})
