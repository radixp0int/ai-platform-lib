import type { ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { focusBoxInput } from './focusBoxInput'

/** A box the way `TextInput` draws one: the shell is the box, the input one child of it. */
function Box({
  children,
  input = <input aria-label="Name" defaultValue="Crestview" />,
  onTook,
}: {
  children?: ReactNode
  input?: ReactNode
  onTook?: (took: boolean) => void
}) {
  return (
    <div
      data-testid="box"
      onMouseDown={(event) => {
        const took = focusBoxInput(event)
        onTook?.(took)
      }}
    >
      {children}
      {input}
    </div>
  )
}

const box = () => screen.getByTestId('box')
const field = () => screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement

describe('focusBoxInput', () => {
  it('sends a press on the box itself to the input, and holds the press back', () => {
    const onTook = vi.fn()
    render(<Box onTook={onTook} />)
    // `fireEvent` returns false when the event was cancelled.
    expect(fireEvent.mouseDown(box())).toBe(false)
    expect(field()).toHaveFocus()
    expect(onTook).toHaveBeenCalledWith(true)
  })

  it('sends a press on an icon, a chip or a hint the same way', async () => {
    render(
      <Box>
        <svg data-testid="icon" />
        <span>status: Active</span>
        <kbd>⌘K</kbd>
      </Box>,
    )
    for (const part of [
      screen.getByTestId('icon'),
      screen.getByText('status: Active'),
      screen.getByText('⌘K'),
    ]) {
      field().blur()
      await userEvent.click(part)
      expect(field()).toHaveFocus()
    }
  })

  it('leaves a press on the input to the browser', () => {
    const onTook = vi.fn()
    render(<Box onTook={onTook} />)
    expect(fireEvent.mouseDown(field())).toBe(true)
    expect(onTook).toHaveBeenCalledWith(false)
  })

  it.each([
    ['a button', <button key="b">Clear</button>, 'Clear'],
    [
      'a link',
      <a key="a" href="/tenants">
        Tenants
      </a>,
      'Tenants',
    ],
    [
      'a focusable hint',
      <span key="s" tabIndex={0}>
        Why?
      </span>,
      'Why?',
    ],
    [
      'a role button',
      <span key="r" role="button">
        Menu
      </span>,
      'Menu',
    ],
    ['a label', <label key="l">Region</label>, 'Region'],
  ])('leaves a press on %s to that control', (_name, control, text) => {
    const onTook = vi.fn()
    render(<Box onTook={onTook}>{control}</Box>)
    expect(fireEvent.mouseDown(screen.getByText(text))).toBe(true)
    expect(field()).not.toHaveFocus()
    expect(onTook).toHaveBeenCalledWith(false)
  })

  it('leaves a press on something inside a control to that control', () => {
    render(
      <Box>
        <button type="button">
          <svg data-testid="glyph" />
        </button>
      </Box>,
    )
    expect(fireEvent.mouseDown(screen.getByTestId('glyph'))).toBe(true)
    expect(field()).not.toHaveFocus()
  })

  it('is not stopped by a control around the box', () => {
    render(
      <div tabIndex={-1}>
        <Box />
      </div>,
    )
    expect(fireEvent.mouseDown(box())).toBe(false)
    expect(field()).toHaveFocus()
  })

  it('leaves any button but the main one, so the context menu still opens', () => {
    render(<Box />)
    expect(fireEvent.mouseDown(box(), { button: 2 })).toBe(true)
    expect(field()).not.toHaveFocus()
  })

  it('leaves a press someone else already took', () => {
    const onTook = vi.fn()
    render(
      <Box onTook={onTook}>
        <span onMouseDown={(event) => event.preventDefault()}>Mine</span>
      </Box>,
    )
    fireEvent.mouseDown(screen.getByText('Mine'))
    expect(field()).not.toHaveFocus()
    expect(onTook).toHaveBeenCalledWith(false)
  })

  it('does nothing for a disabled input', () => {
    render(<Box input={<input aria-label="Name" disabled />} />)
    expect(fireEvent.mouseDown(box())).toBe(true)
    expect(field()).not.toHaveFocus()
  })

  it('focuses a read-only input, as a press in one does', () => {
    render(<Box input={<input aria-label="Name" readOnly defaultValue="Locked" />} />)
    expect(fireEvent.mouseDown(box())).toBe(false)
    expect(field()).toHaveFocus()
  })

  it('does nothing when there is no input among the children', () => {
    const onTook = vi.fn()
    render(
      <Box input={<button type="button">Pick a date</button>} onTook={onTook}>
        <span>Calendar</span>
      </Box>,
    )
    expect(fireEvent.mouseDown(screen.getByText('Calendar'))).toBe(true)
    expect(onTook).toHaveBeenCalledWith(false)
  })

  it('does not take a field further inside as the box’s input', () => {
    render(
      <Box>
        <span>
          <input aria-label="Inner" />
        </span>
      </Box>,
    )
    // The nested one is its own field: the box's input is its own child.
    fireEvent.mouseDown(box())
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
  })

  it('skips a hidden input to find the real one', () => {
    render(
      <Box>
        <input type="hidden" name="token" />
      </Box>,
    )
    fireEvent.mouseDown(box())
    expect(field()).toHaveFocus()
  })

  describe('the caret', () => {
    // jsdom lays nothing out, so the input is placed by hand: 100 to 200 across.
    const placed = () =>
      vi.spyOn(field(), 'getBoundingClientRect').mockReturnValue({
        left: 100,
        right: 200,
      } as DOMRect)

    it('goes to the start for a press left of the input, as a press in the box’s left padding', () => {
      render(<Box />)
      placed()
      field().setSelectionRange(4, 4)
      fireEvent.mouseDown(box(), { clientX: 60 })
      expect(field().selectionStart).toBe(0)
      expect(field().selectionEnd).toBe(0)
    })

    it('goes to the end for a press right of the input', () => {
      render(<Box />)
      placed()
      fireEvent.mouseDown(box(), { clientX: 240 })
      expect(field().selectionStart).toBe('Crestview'.length)
      expect(field().selectionEnd).toBe('Crestview'.length)
    })

    it('is left where it is for a press above or below the text', () => {
      render(<Box />)
      placed()
      field().setSelectionRange(4, 4)
      fireEvent.mouseDown(box(), { clientX: 150 })
      expect(field()).toHaveFocus()
      expect(field().selectionStart).toBe(4)
    })

    it('collapses a selection when the press is beside the input', () => {
      render(<Box />)
      placed()
      field().setSelectionRange(0, 9)
      fireEvent.mouseDown(box(), { clientX: 240 })
      expect(field().selectionStart).toBe(9)
      expect(field().selectionEnd).toBe(9)
    })

    it('is not placed in a field that has no caret, such as an email box', () => {
      render(<Box input={<input aria-label="Name" type="email" defaultValue="a@b.co" />} />)
      placed()
      expect(() => fireEvent.mouseDown(box(), { clientX: 60 })).not.toThrow()
      expect(field()).toHaveFocus()
    })
  })
})
