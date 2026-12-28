import { createRef, useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Modal } from './modal'

// jsdom has no top layer: `showModal` and `close` only have to flip `open`.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})

const dialog = () => document.querySelector('dialog') as HTMLDialogElement
const shell = () => dialog().firstElementChild as HTMLElement

describe('Modal', () => {
  it('shows nothing until opened, and is a dialog named by its title', () => {
    const { rerender } = render(<Modal open={false} onOpenChange={() => {}} title="Delete chat" />)
    expect(dialog()).not.toHaveAttribute('open')
    rerender(<Modal open onOpenChange={() => {}} title="Delete chat" />)
    expect(dialog()).toHaveAttribute('open')
    expect(screen.getByRole('dialog', { name: 'Delete chat' })).toBeInTheDocument()
  })

  it('describes itself, when it has a description', () => {
    const { rerender } = render(
      <Modal open onOpenChange={() => {}} title="Delete chat" description="It cannot be undone." />,
    )
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('It cannot be undone.')
    rerender(<Modal open onOpenChange={() => {}} title="Delete chat" />)
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby')
  })

  it('shows its content and footer, and leaves out what is not given', () => {
    const { rerender } = render(
      <Modal open onOpenChange={() => {}} title="T" footer={<button type="button">Delete</button>}>
        <p>Are you sure?</p>
      </Modal>,
    )
    expect(screen.getByText('Are you sure?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    rerender(<Modal open onOpenChange={() => {}} title="T" />)
    expect(dialog().querySelector('footer')).toBeNull()
    expect(shell().querySelector('header')).toHaveClass('pb-5')
  })

  it.each([
    ['sm', 'max-w-sm'],
    ['md', 'max-w-lg'],
    ['lg', 'max-w-2xl'],
  ] as const)('has a %s size', (size, cls) => {
    render(<Modal open onOpenChange={() => {}} title="T" size={size} />)
    expect(shell()).toHaveClass(cls)
  })

  it.each([
    ['brand', 'text-brand-fg'],
    ['neutral', 'text-ink-soft'],
    ['success', 'text-success-fg'],
    ['warning', 'text-warning'],
    ['danger', 'text-danger-fg'],
  ] as const)('tones its icon %s', (tone, cls) => {
    render(
      <Modal
        open
        onOpenChange={() => {}}
        title="T"
        icon={<svg data-testid="icon" />}
        iconTone={tone}
      />,
    )
    expect(screen.getByTestId('icon').parentElement).toHaveClass(cls)
  })

  it('takes a class for the dialog and one for its surface', () => {
    render(
      <Modal open onOpenChange={() => {}} title="T" className="outer" contentClassName="inner" />,
    )
    expect(dialog()).toHaveClass('outer')
    expect(shell()).toHaveClass('inner')
  })

  it('focuses the element it is asked to when it opens', () => {
    const ref = createRef<HTMLInputElement>()
    render(
      <Modal open onOpenChange={() => {}} title="T" initialFocusRef={ref}>
        <input ref={ref} aria-label="Name" />
      </Modal>,
    )
    expect(ref.current).toHaveFocus()
  })

  it('closes when it is told to, and forgets that it was expanded', async () => {
    function Host() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button type="button" onClick={() => setOpen((o) => !o)}>
            Toggle
          </button>
          <Modal open={open} onOpenChange={setOpen} title="T" expandable />
        </>
      )
    }
    render(<Host />)
    await userEvent.click(screen.getByRole('button', { name: 'Expand dialog', hidden: true }))
    expect(shell()).toHaveAttribute('data-expanded', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Toggle', hidden: true }))
    expect(dialog()).not.toHaveAttribute('open')
    await userEvent.click(screen.getByRole('button', { name: 'Toggle', hidden: true }))
    expect(shell()).not.toHaveAttribute('data-expanded')
  })
})

describe('Modal controls', () => {
  it('has a close button, with a name that can change, and can do without one', async () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(<Modal open onOpenChange={onOpenChange} title="T" />)
    await userEvent.click(screen.getByRole('button', { name: 'Close dialog' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    rerender(<Modal open onOpenChange={onOpenChange} title="T" closeLabel="Done" />)
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
    rerender(<Modal open onOpenChange={onOpenChange} title="T" showCloseButton={false} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('expands and restores, naming each state', async () => {
    render(<Modal open onOpenChange={() => {}} title="T" expandable />)
    const expand = screen.getByRole('button', { name: 'Expand dialog' })
    expect(expand).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(expand)
    const restore = screen.getByRole('button', { name: 'Restore dialog size' })
    expect(restore).toHaveAttribute('aria-pressed', 'true')
    expect(shell()).toHaveAttribute('data-expanded', 'true')
    await userEvent.click(restore)
    expect(shell()).not.toHaveAttribute('data-expanded')
  })

  it('takes other names for expand and restore', async () => {
    render(
      <Modal
        open
        onOpenChange={() => {}}
        title="T"
        expandable
        expandLabel="Bigger"
        restoreLabel="Smaller"
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Bigger' }))
    expect(screen.getByRole('button', { name: 'Smaller' })).toBeInTheDocument()
  })

  it('leaves room in the heading for the buttons it has', () => {
    const { rerender } = render(<Modal open onOpenChange={() => {}} title="T" expandable />)
    const heading = () => screen.getByRole('heading').parentElement!
    expect(heading()).toHaveClass('pr-20')
    rerender(<Modal open onOpenChange={() => {}} title="T" expandable showCloseButton={false} />)
    expect(heading()).toHaveClass('pr-8')
    rerender(<Modal open onOpenChange={() => {}} title="T" />)
    expect(heading()).toHaveClass('pr-8')
    rerender(<Modal open onOpenChange={() => {}} title="T" showCloseButton={false} />)
    expect(heading().className).not.toContain('pr-')
  })
})

describe('Modal dismissal', () => {
  it('closes on a click on the backdrop, but not on a click inside', () => {
    const onOpenChange = vi.fn()
    render(
      <Modal open onOpenChange={onOpenChange} title="T">
        <p>Inside</p>
      </Modal>,
    )
    fireEvent.click(screen.getByText('Inside'))
    expect(onOpenChange).not.toHaveBeenCalled()
    fireEvent.click(dialog())
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('can ignore the backdrop', () => {
    const onOpenChange = vi.fn()
    render(<Modal open onOpenChange={onOpenChange} title="T" dismissOnBackdrop={false} />)
    fireEvent.click(dialog())
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('closes on Escape, taking the close into its own hands', () => {
    const onOpenChange = vi.fn()
    render(<Modal open onOpenChange={onOpenChange} title="T" />)
    const cancel = new Event('cancel', { cancelable: true })
    act(() => {
      dialog().dispatchEvent(cancel)
    })
    expect(cancel.defaultPrevented).toBe(true)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('can ignore Escape, and still keeps the browser from closing it', () => {
    const onOpenChange = vi.fn()
    render(<Modal open onOpenChange={onOpenChange} title="T" dismissOnEscape={false} />)
    const cancel = new Event('cancel', { cancelable: true })
    act(() => {
      dialog().dispatchEvent(cancel)
    })
    expect(cancel.defaultPrevented).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('leaves a dialog nested in it, and a file picker, to themselves', () => {
    const outer = vi.fn()
    const inner = vi.fn()
    render(
      <Modal open onOpenChange={outer} title="Outer">
        <input type="file" aria-label="File" />
        <Modal open onOpenChange={inner} title="Inner" />
      </Modal>,
    )
    const nested = screen.getByRole('dialog', { name: 'Inner' })
    act(() => {
      nested.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }))
      nested.dispatchEvent(new Event('close'))
      screen.getByLabelText('File').dispatchEvent(new Event('cancel', { bubbles: true }))
    })
    expect(inner).toHaveBeenCalled()
    expect(outer).not.toHaveBeenCalled()
  })

  it('does not report a close it was told to make', () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(<Modal open onOpenChange={onOpenChange} title="T" />)
    rerender(<Modal open={false} onOpenChange={onOpenChange} title="T" />)
    act(() => {
      dialog().dispatchEvent(new Event('close'))
    })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('reports the browser closing it', () => {
    const onOpenChange = vi.fn()
    render(<Modal open onOpenChange={onOpenChange} title="T" />)
    act(() => {
      dialog().dispatchEvent(new Event('close'))
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
