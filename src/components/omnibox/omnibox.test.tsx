import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Omnibox } from './omnibox'
import type { OmniboxGroup, OmniboxProps } from './types'

const groups = (onSelect = vi.fn()): OmniboxGroup[] => [
  {
    id: 'search',
    label: 'Search',
    items: [
      { id: 'all', label: 'Search everything for “cre”', hint: '?search=cre', onSelect, icon: 'S' },
      { id: 'name', label: 'Name contains “cre”', hint: 'name__icontains', onSelect },
    ],
  },
  { id: 'status', label: 'Status', items: [{ id: 'active', label: 'Active', onSelect }] },
]

/** The field is the parent's to hold, as a real one would. */
function Host(props: Partial<OmniboxProps> & { initial?: string }) {
  const { initial = '', onValueChange, ...rest } = props
  const [value, setValue] = useState(initial)
  return (
    <Omnibox
      label="Search and filter"
      {...rest}
      value={value}
      onValueChange={(v) => {
        setValue(v)
        onValueChange?.(v)
      }}
    />
  )
}

const field = () => screen.getByRole('combobox', { name: 'Search and filter' })

describe('Omnibox', () => {
  describe('the field', () => {
    it('is a combobox named by its label, closed until it is used', () => {
      render(<Host placeholder="Search…" />)
      expect(field()).toHaveAttribute('aria-expanded', 'false')
      expect(field()).toHaveAttribute('placeholder', 'Search…')
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('reports typing', async () => {
      const onValueChange = vi.fn()
      render(<Host onValueChange={onValueChange} />)
      await userEvent.type(field(), 'cre')
      expect(onValueChange).toHaveBeenLastCalledWith('cre')
      expect(field()).toHaveValue('cre')
    })

    it('focuses search after an opening dialog settles and cancels pending focus when removed', () => {
      const frames: FrameRequestCallback[] = []
      const request = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((callback) => frames.push(callback))
      const cancel = vi.spyOn(window, 'cancelAnimationFrame')
      const { unmount } = render(<Host autoFocus groups={groups()} />)
      // A dialog can move focus after React mounts its children.
      field().blur()
      frames[0](0)
      expect(field()).toHaveFocus()
      expect(screen.getByRole('listbox')).toBeInTheDocument()
      unmount()
      expect(cancel).toHaveBeenCalledWith(request.mock.results[0].value)

      const pending = render(<Host autoFocus />)
      pending.unmount()
      expect(cancel).toHaveBeenCalledWith(request.mock.results[1].value)
      expect(() => frames[1](0)).not.toThrow()
    })

    it('has a suffix at its right edge, and takes a class', () => {
      const { container } = render(<Host suffix={<kbd>⌘K</kbd>} className="mine" />)
      expect(screen.getByText('⌘K')).toBeInTheDocument()
      expect(container.firstChild).toHaveClass('mine')
    })

    it('has a stronger look on the navy band', () => {
      const { container } = render(<Host tone="inverse" />)
      expect(container.querySelector('[data-tone="inverse"]')).not.toBeNull()
    })
  })

  describe('the chips', () => {
    it('shows each filter with its qualifier, and removes it', async () => {
      const onRemove = vi.fn()
      render(
        <Host
          chips={[
            { id: 'a', prefix: 'status: ', label: 'Active', onRemove, title: 'status: Active' },
            { id: 'b', label: <b>Rich</b>, onRemove: () => {} },
            { id: 'c', label: 'Fixed', removeLabel: 'Drop the fixed one', onRemove: () => {} },
            { id: 'd', label: 'Read only' },
          ]}
        />,
      )
      expect(screen.getByText('status:')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Remove status: Active' }))
      expect(onRemove).toHaveBeenCalledTimes(1)
      expect(screen.getByRole('button', { name: 'Remove filter' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Drop the fixed one' })).toBeInTheDocument()
      // A chip with no handler cannot be removed.
      expect(screen.getAllByRole('button')).toHaveLength(3)
      expect(screen.getByTitle('status: Active')).toBeInTheDocument()
    })

    it('removes the last one with Backspace in an empty field, when asked to', async () => {
      const onRemoveLast = vi.fn()
      const user = userEvent.setup()
      const { rerender } = render(
        <Host chips={[{ id: 'a', label: 'Active' }]} onRemoveLast={onRemoveLast} />,
      )
      await user.click(field())
      await user.keyboard('{Backspace}')
      expect(onRemoveLast).toHaveBeenCalledTimes(1)

      await user.keyboard('x{Backspace}')
      expect(onRemoveLast).toHaveBeenCalledTimes(1)

      rerender(<Host chips={[{ id: 'a', label: 'Active' }]} />)
      await user.keyboard('{Backspace}{Backspace}')
      expect(onRemoveLast).toHaveBeenCalledTimes(1)
    })

    it('does nothing on Backspace with no chip to remove', async () => {
      const onRemoveLast = vi.fn()
      render(<Host onRemoveLast={onRemoveLast} />)
      await userEvent.click(field())
      await userEvent.keyboard('{Backspace}')
      expect(onRemoveLast).not.toHaveBeenCalled()
    })
  })

  describe('the click area', () => {
    const box = () => field().parentElement!

    it('puts focus in the field for a press on its padding, the icon or a chip', async () => {
      render(<Host chips={[{ id: 'a', label: 'Active' }]} />)
      expect(box()).toHaveClass('cursor-text')
      for (const part of [box(), box().querySelector('svg')!, screen.getByText('Active')]) {
        field().blur()
        await userEvent.click(part)
        expect(field()).toHaveFocus()
      }
    })

    it('opens the menu again, as a press in the field does after the menu was dismissed', async () => {
      const user = userEvent.setup()
      render(<Host groups={groups()} />)
      await user.type(field(), 'cre')
      await user.keyboard('{Escape}')
      expect(field()).toHaveAttribute('aria-expanded', 'false')
      await user.click(box())
      expect(field()).toHaveFocus()
      expect(field()).toHaveAttribute('aria-expanded', 'true')
    })

    it('leaves a chip’s remove button to remove the chip', async () => {
      const onRemove = vi.fn()
      render(<Host chips={[{ id: 'a', label: 'Active', onRemove }]} />)
      await userEvent.click(screen.getByRole('button', { name: 'Remove Active' }))
      expect(onRemove).toHaveBeenCalledTimes(1)
      expect(field()).not.toHaveFocus()
    })
  })

  describe('the suggestions', () => {
    it('open on typing, grouped, each naming the query it makes', async () => {
      render(<Host groups={groups()} />)
      await userEvent.type(field(), 'cre')
      const list = screen.getByRole('listbox', { name: 'Search and filter' })
      expect(field()).toHaveAttribute('aria-expanded', 'true')
      expect(within(list).getAllByRole('option')).toHaveLength(3)
      expect(within(list).getByText('Search')).toBeInTheDocument()
      expect(within(list).getByText('Status')).toBeInTheDocument()
      expect(within(list).getByText('?search=cre')).toBeInTheDocument()
      expect(within(list).getByText('S')).toBeInTheDocument()
      expect(field()).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[0].id)
    })

    it('shows a keyboard legend, which can be replaced or dropped', async () => {
      const { rerender } = render(<Host groups={groups()} initial="c" />)
      await userEvent.click(field())
      expect(screen.getByText('remove last chip')).toBeInTheDocument()
      rerender(<Host groups={groups()} initial="c" hints={<span>Custom hint</span>} />)
      expect(screen.getByText('Custom hint')).toBeInTheDocument()
      rerender(<Host groups={groups()} initial="c" hints={null} />)
      expect(screen.queryByText('Custom hint')).not.toBeInTheDocument()
    })

    it('moves the highlight with the arrow keys, wrapping at either end', async () => {
      const user = userEvent.setup()
      render(<Host groups={groups()} />)
      await user.type(field(), 'c')
      const selected = () =>
        screen.getAllByRole('option').findIndex((o) => o.getAttribute('aria-selected') === 'true')
      expect(selected()).toBe(0)
      await user.keyboard('{ArrowDown}')
      expect(selected()).toBe(1)
      await user.keyboard('{ArrowDown}{ArrowDown}')
      expect(selected()).toBe(0)
      await user.keyboard('{ArrowUp}')
      expect(selected()).toBe(2)
    })

    it('follows the pointer', async () => {
      const user = userEvent.setup()
      render(<Host groups={groups()} />)
      await user.type(field(), 'c')
      await user.hover(screen.getAllByRole('option')[2])
      expect(screen.getAllByRole('option')[2]).toHaveAttribute('aria-selected', 'true')
    })

    it('applies the highlighted one with Enter, and closes', async () => {
      const onSelect = vi.fn()
      const user = userEvent.setup()
      render(<Host groups={groups(onSelect)} />)
      await user.type(field(), 'c')
      await user.keyboard('{ArrowDown}{Enter}')
      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('applies one that is clicked', async () => {
      const onSelect = vi.fn()
      const user = userEvent.setup()
      render(<Host groups={groups(onSelect)} />)
      await user.type(field(), 'c')
      await user.click(screen.getByRole('option', { name: /Active/ }))
      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('opens again on a click on the field, and on ArrowDown when closed', async () => {
      const user = userEvent.setup()
      render(<Host groups={groups()} />)
      await user.type(field(), 'c')
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
      await user.click(field())
      expect(screen.getByRole('listbox')).toBeInTheDocument()
      await user.keyboard('{Escape}{ArrowUp}')
      expect(screen.getByRole('listbox')).toBeInTheDocument()
    })

    it('closes with Escape, and on a press outside', async () => {
      const user = userEvent.setup()
      render(
        <>
          <Host groups={groups()} />
          <button type="button">Elsewhere</button>
        </>,
      )
      await user.type(field(), 'c')
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
      await user.click(field())
      await user.click(screen.getByRole('button', { name: 'Elsewhere' }))
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    // A host such as a popover closes on Escape unless something inside took the press.
    // `fireEvent` answers false for a press that was taken.
    it('takes Escape when it closes a list laid over the page', async () => {
      render(<Host groups={groups()} />)
      await userEvent.type(field(), 'c')
      expect(fireEvent.keyDown(field(), { key: 'Escape' })).toBe(false)
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('leaves Escape to the host when there is no list to close', async () => {
      render(<Host />)
      await userEvent.type(field(), 'c')
      expect(fireEvent.keyDown(field(), { key: 'Escape' })).toBe(true)
    })

    it('closes an inline list and leaves the same Escape to the panel around it', async () => {
      render(<Host groups={groups()} menuPlacement="inline" />)
      await userEvent.type(field(), 'c')
      expect(fireEvent.keyDown(field(), { key: 'Escape' })).toBe(true)
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('keeps the highlight where it was while the list changes under it', async () => {
      const user = userEvent.setup()
      const { rerender } = render(<Host groups={groups()} initial="c" />)
      await user.click(field())
      await user.keyboard('{ArrowDown}{ArrowDown}')
      rerender(<Host groups={groups().slice(0, 1)} initial="c" />)
      expect(screen.getAllByRole('option')).toHaveLength(2)
      expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true')
    })

    it('tells the host when the menu appears and goes away', async () => {
      const onMenuChange = vi.fn()
      const user = userEvent.setup()
      render(<Host groups={groups()} onMenuChange={onMenuChange} />)
      expect(onMenuChange).toHaveBeenLastCalledWith(false)
      await user.type(field(), 'c')
      expect(onMenuChange).toHaveBeenLastCalledWith(true)
      await user.keyboard('{Escape}')
      expect(onMenuChange).toHaveBeenLastCalledWith(false)
    })

    it('does nothing on Enter with nothing to apply', async () => {
      const user = userEvent.setup()
      render(<Host />)
      await user.type(field(), 'c{Enter}')
      expect(field()).toHaveValue('c')
    })
  })

  describe('the quick picks', () => {
    const quick = (
      <>
        <button type="button">Status</button>
        <button type="button">Owner</button>
        <button type="button" disabled>
          Hidden
        </button>
        <button type="button">Date</button>
      </>
    )

    it('show while the field is empty and focused, and give way to typing', async () => {
      const user = userEvent.setup()
      function Both() {
        const [value, setValue] = useState('')
        return (
          <Omnibox
            label="Search and filter"
            value={value}
            onValueChange={setValue}
            quick={quick}
            groups={value ? groups() : []}
          />
        )
      }
      render(<Both />)
      await user.click(field())
      expect(screen.getByRole('group', { name: 'Search and filter' })).toBeInTheDocument()
      expect(field()).not.toHaveAttribute('aria-activedescendant')
      await user.type(field(), 'c')
      expect(screen.queryByRole('group')).not.toBeInTheDocument()
      expect(screen.getByRole('listbox')).toBeInTheDocument()
    })

    it('can be built from a function that closes them', async () => {
      const user = userEvent.setup()
      render(
        <Host
          quick={({ close }) => (
            <button type="button" onClick={close}>
              Close picks
            </button>
          )}
        />,
      )
      await user.click(field())
      await user.click(screen.getByRole('button', { name: 'Close picks' }))
      expect(screen.queryByRole('group')).not.toBeInTheDocument()
    })

    it('are walked with the arrow keys, skipping disabled ones, and Up from the first goes back', async () => {
      const user = userEvent.setup()
      render(<Host quick={quick} />)
      await user.click(field())
      await user.keyboard('{ArrowDown}')
      expect(screen.getByRole('button', { name: 'Status' })).toHaveFocus()
      await user.keyboard('{ArrowRight}')
      expect(screen.getByRole('button', { name: 'Owner' })).toHaveFocus()
      await user.keyboard('{ArrowDown}')
      expect(screen.getByRole('button', { name: 'Date' })).toHaveFocus()
      await user.keyboard('{ArrowDown}')
      expect(screen.getByRole('button', { name: 'Date' })).toHaveFocus()
      await user.keyboard('{ArrowLeft}')
      expect(screen.getByRole('button', { name: 'Owner' })).toHaveFocus()
      await user.keyboard('{ArrowUp}{ArrowUp}')
      expect(field()).toHaveFocus()
      // Returning to the field did not reopen what was already open.
      expect(screen.getByRole('group')).toBeInTheDocument()
    })

    it('hand focus back to the field on Escape without opening it again', async () => {
      const user = userEvent.setup()
      render(<Host quick={quick} />)
      await user.click(field())
      await user.keyboard('{ArrowDown}{Escape}')
      expect(field()).toHaveFocus()
      expect(screen.queryByRole('group')).not.toBeInTheDocument()
    })

    it('ignore keys that are not arrows, and a press inside them does not blur the field', async () => {
      const user = userEvent.setup()
      render(<Host quick={quick} />)
      await user.click(field())
      await user.keyboard('{ArrowDown}a')
      expect(screen.getByRole('button', { name: 'Status' })).toHaveFocus()
      const group = screen.getByRole('group')
      expect(fireEvent.pointerDown(group)).toBe(false)
    })

    it('ignore an arrow that comes from somewhere other than a pick', () => {
      render(<Host quick={<div data-testid="plain">x</div>} />)
      fireEvent.focus(field())
      fireEvent.keyDown(screen.getByTestId('plain'), { key: 'ArrowDown' })
      expect(screen.getByRole('group')).toBeInTheDocument()
    })
  })

  describe('the shortcut', () => {
    it('focuses the field with Ctrl or Cmd and the letter, from anywhere', () => {
      render(<Host shortcut="k" />)
      fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
      expect(field()).toHaveFocus()
      ;(document.activeElement as HTMLElement).blur()
      fireEvent.keyDown(document, { key: 'K', metaKey: true })
      expect(field()).toHaveFocus()
    })

    it('takes a slash on its own, but leaves it to another field being typed in', () => {
      render(
        <>
          <input aria-label="Notes" />
          <Host shortcut="/" />
        </>,
      )
      fireEvent.keyDown(document.body, { key: '/' })
      expect(field()).toHaveFocus()
      const notes = screen.getByRole('textbox', { name: 'Notes' })
      notes.focus()
      fireEvent.keyDown(notes, { key: '/' })
      expect(notes).toHaveFocus()
    })

    it('announces the shortcut on the field, and nothing without one', () => {
      const { unmount } = render(<Host shortcut="mod+k" />)
      expect(field()).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K')
      unmount()
      render(<Host />)
      expect(field()).not.toHaveAttribute('aria-keyshortcuts')
    })

    it('ignores the letter alone, and does nothing without one', () => {
      const { unmount } = render(<Host shortcut="k" />)
      fireEvent.keyDown(document, { key: 'k' })
      expect(field()).not.toHaveFocus()
      unmount()
      render(<Host />)
      fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
      expect(field()).not.toHaveFocus()
    })
  })
})

describe('Omnibox when focus moves on', () => {
  it('closes its menu', async () => {
    render(
      <>
        <Host initial="cre" groups={groups()} />
        <button type="button">after</button>
      </>,
    )
    await userEvent.click(field())
    expect(field()).toHaveAttribute('aria-expanded', 'true')
    screen.getByRole('button', { name: 'after' }).focus()
    await vi.waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'))
  })

  it('stays open while focus is inside it, as among the quick picks', async () => {
    render(<Host quick={<button type="button">30D</button>} />)
    await userEvent.click(field())
    await userEvent.tab()
    expect(screen.getByRole('button', { name: '30D' })).toHaveFocus()
    expect(field()).toHaveAttribute('aria-expanded', 'true')
  })
})
