import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SlideOver } from './slide-over'
import type { SlideOverProps } from './types'

// jsdom lays nothing out, so it reports no control as visible; the drawer only
// moves focus between the ones that are.
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([
    {} as DOMRect,
  ] as unknown as DOMRectList)
})

function setup(props: Partial<SlideOverProps> = {}) {
  const onClose = vi.fn()
  const view = render(
    <SlideOver open onOpenChange={onClose} label="Filters" {...props}>
      <button type="button">First</button>
      <input aria-label="Middle" />
      <button type="button">Last</button>
    </SlideOver>,
  )
  return { onClose, ...view }
}

const drawer = () => screen.getByRole('dialog', { name: 'Filters' })

describe('SlideOver', () => {
  it('draws nothing while closed', () => {
    setup({ open: false })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close filters' })).not.toBeInTheDocument()
  })

  it('is a modal dialog named by its label, holding its children', () => {
    setup()
    expect(drawer()).toHaveAttribute('aria-modal', 'true')
    expect(drawer()).toContainElement(screen.getByRole('button', { name: 'First' }))
  })

  it('closes from the scrim, which says what it closes', async () => {
    const { onClose } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Close filters' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  describe('placement', () => {
    it('sits on the left, inside its container, with a shadow', () => {
      setup()
      expect(drawer()).toHaveClass('absolute', 'left-0', 'shadow-xl')
      expect(screen.getByRole('button', { name: 'Close filters' })).toHaveClass(
        'absolute',
        'bg-scrim/30',
      )
    })

    it('can sit on the right, over the viewport, with no shadow and its own scrim and class', () => {
      setup({
        side: 'right',
        position: 'fixed',
        shadow: false,
        scrimClassName: 'bg-black/50',
        className: 'w-80',
      })
      expect(drawer()).toHaveClass('fixed', 'right-0', 'w-80')
      expect(drawer()).not.toHaveClass('shadow-xl')
      expect(screen.getByRole('button', { name: 'Close filters' })).toHaveClass(
        'fixed',
        'bg-black/50',
      )
    })
  })

  describe('focus', () => {
    it('moves to the first control when it opens', () => {
      setup()
      expect(screen.getByRole('button', { name: 'First' })).toHaveFocus()
    })

    it('moves to the drawer itself when it has no controls', () => {
      render(
        <SlideOver open onOpenChange={() => {}} label="Filters">
          <p>Nothing to press</p>
        </SlideOver>,
      )
      expect(drawer()).toHaveFocus()
    })

    it('goes back to where it was when it closes', async () => {
      function Host() {
        const [open, setOpen] = useState(false)
        return (
          <>
            <button type="button" onClick={() => setOpen(true)}>
              Open
            </button>
            <SlideOver open={open} onOpenChange={() => setOpen(false)} label="Filters">
              <button type="button">Inside</button>
            </SlideOver>
          </>
        )
      }
      const user = userEvent.setup()
      render(<Host />)
      await user.click(screen.getByRole('button', { name: 'Open' }))
      expect(screen.getByRole('button', { name: 'Inside' })).toHaveFocus()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus()
    })

    it('stays inside: Tab from the last control goes to the first, and Shift+Tab the other way', () => {
      setup()
      const first = screen.getByRole('button', { name: 'First' })
      const last = screen.getByRole('button', { name: 'Last' })
      last.focus()
      fireEvent.keyDown(document, { key: 'Tab' })
      expect(first).toHaveFocus()
      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
      expect(last).toHaveFocus()
    })

    it('leaves Tab alone between controls', () => {
      setup()
      screen.getByLabelText('Middle').focus()
      const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      document.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    })

    it('brings focus back in when it is outside', () => {
      setup()
      ;(document.activeElement as HTMLElement).blur()
      fireEvent.keyDown(document, { key: 'Tab' })
      expect(screen.getByRole('button', { name: 'First' })).toHaveFocus()
    })

    it('keeps focus on the drawer when there is nothing to move to', () => {
      render(
        <SlideOver open onOpenChange={() => {}} label="Filters">
          <p>Nothing to press</p>
        </SlideOver>,
      )
      fireEvent.keyDown(document, { key: 'Tab' })
      expect(drawer()).toHaveFocus()
    })
  })

  describe('Escape', () => {
    it('closes', () => {
      const { onClose } = setup()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('leaves a key something inside already used', () => {
      const { onClose } = setup()
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      event.preventDefault()
      document.dispatchEvent(event)
      expect(onClose).not.toHaveBeenCalled()
    })

    it('calls the latest onClose, not the one it opened with', () => {
      const first = vi.fn()
      const second = vi.fn()
      const { rerender } = render(
        <SlideOver open onOpenChange={first} label="Filters">
          <button type="button">x</button>
        </SlideOver>,
      )
      rerender(
        <SlideOver open onOpenChange={second} label="Filters">
          <button type="button">x</button>
        </SlideOver>,
      )
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(first).not.toHaveBeenCalled()
      expect(second).toHaveBeenCalledTimes(1)
    })

    it('stops listening once closed', () => {
      const { onClose, rerender } = setup()
      rerender(
        <SlideOver open={false} onOpenChange={onClose} label="Filters">
          <button type="button">x</button>
        </SlideOver>,
      )
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(onClose).not.toHaveBeenCalled()
    })
  })
})
