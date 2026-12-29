import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QueueRow } from './queue-row'
import type { QueueRowProps } from '../types'

afterEach(() => vi.restoreAllMocks())

const item = { id: 7, text: 'Summarise the renewal' }
function setup(props: Partial<QueueRowProps> = {}) {
  const handlers = {
    onSendNow: vi.fn(),
    onEdit: vi.fn(),
    onEditing: vi.fn(),
    onMove: vi.fn(),
    onRemove: vi.fn(),
    onFocusSibling: vi.fn(),
    registerRef: vi.fn(),
  }
  const ui = (p: Partial<QueueRowProps> = {}) => (
    <ul>
      <QueueRow
        item={item}
        index={1}
        total={3}
        next={false}
        held={false}
        busy
        compact={false}
        minimized={false}
        {...handlers}
        {...props}
        {...p}
      />
    </ul>
  )
  const view = render(ui())
  return {
    ...handlers,
    ...view,
    row: () => screen.getByRole('listitem'),
    rerenderWith: (p: Partial<QueueRowProps>) => view.rerender(ui(p)),
  }
}
const button = (name: RegExp | string) => screen.getByRole('button', { name })
/** Clicking a message's text is how it is edited. */
const clickText = () => userEvent.click(screen.getByText(item.text))
const handle = () => screen.getByTitle('Drag to reorder')

describe('QueueRow', () => {
  it('is a focusable row named by its place in the queue and its text', () => {
    const { row } = setup()
    expect(row()).toHaveAttribute('tabindex', '0')
    expect(row()).toHaveAccessibleName('Queued message 2 of 3: Summarise the renewal')
    expect(row()).toHaveAttribute('aria-keyshortcuts', 'Enter Backspace Alt+ArrowUp Alt+ArrowDown')
  })

  it('hands its element to the dock, and takes it back when it goes', () => {
    const { registerRef, unmount } = setup()
    expect(registerRef).toHaveBeenCalledWith(7, expect.any(HTMLLIElement))
    unmount()
    expect(registerRef).toHaveBeenLastCalledWith(7, null)
  })

  it('marks the one that runs next with the edge, and no longer writes what it waits for', () => {
    const { rerenderWith } = setup({ next: true, index: 0 })
    for (const gone of [
      'Sends when this reply finishes',
      'Sending…',
      'Paused — this one is next',
      'Runs first when you start the queue',
    ]) {
      expect(screen.queryByText(gone)).not.toBeInTheDocument()
    }
    rerenderWith({ next: true, index: 0, busy: false, held: true })
    expect(screen.queryByText('Paused — this one is next')).not.toBeInTheDocument()
  })

  it('gives every row one line, the next one included', () => {
    const { rerenderWith } = setup()
    expect(screen.getByText(item.text)).toHaveClass('truncate')
    rerenderWith({ next: true, index: 0 })
    expect(screen.getByText(item.text)).toHaveClass('truncate')
    expect(screen.getByText(item.text)).not.toHaveClass('line-clamp-2')
  })

  describe('simple', () => {
    it('hands a click to onPull instead of opening the editor', async () => {
      const onPull = vi.fn()
      setup({ simple: true, onPull })
      await clickText()
      expect(onPull).toHaveBeenCalledWith(7)
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })

    it('does the same from the keyboard, Enter on the row', async () => {
      const onPull = vi.fn()
      const { row } = setup({ simple: true, onPull })
      row().focus()
      await userEvent.keyboard('{Enter}')
      expect(onPull).toHaveBeenCalledWith(7)
    })

    it('has a remove button on every row, the first included, and no drag handle, menu or send now', async () => {
      const { onRemove, rerenderWith } = setup({ simple: true, next: true, index: 0 })
      expect(screen.queryByTitle('Drag to reorder')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /more options/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /send message/i })).not.toBeInTheDocument()
      await userEvent.click(button('Remove queued message 1'))
      expect(onRemove).toHaveBeenCalledWith(7)
      rerenderWith({ next: false, index: 1 })
      expect(button('Remove queued message 2')).toBeInTheDocument()
    })

    it('does not reorder with Alt+arrow, and drops no dragged row', () => {
      const { row, onMove } = setup({ simple: true })
      row().focus()
      fireEvent.keyDown(row(), { key: 'ArrowUp', altKey: true })
      expect(onMove).not.toHaveBeenCalled()
      expect(row()).toHaveAttribute('aria-keyshortcuts', 'Enter Backspace')
    })
  })

  it('dims its text while the queue is held', () => {
    const { rerenderWith } = setup({ held: true })
    expect(screen.getByText(item.text).parentElement).toHaveClass('opacity-60')
    rerenderWith({ held: false })
    expect(screen.getByText(item.text).parentElement).not.toHaveClass('opacity-60')
  })
})

describe('QueueRow actions', () => {
  it('offers Send now only on the next row, and Remove on the others', async () => {
    const { onSendNow, onRemove, rerenderWith } = setup()
    expect(screen.queryByRole('button', { name: /Send message/ })).not.toBeInTheDocument()
    await userEvent.click(button('Remove queued message 2'))
    expect(onRemove).toHaveBeenCalledWith(7)
    rerenderWith({ next: true, index: 0 })
    await userEvent.click(button(/Send message 1 now/))
    expect(onSendNow).toHaveBeenCalledWith(7)
    expect(screen.queryByRole('button', { name: /Remove queued message/ })).not.toBeInTheDocument()
  })

  it('has no inline actions in the compact size, or folded', () => {
    const { rerenderWith } = setup({ compact: true })
    expect(screen.queryByTitle('Drag to reorder')).not.toBeInTheDocument()
    rerenderWith({ minimized: true })
    expect(screen.queryByTitle('Drag to reorder')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('has no pencil: clicking the text opens the editor, in every size', async () => {
    const { rerenderWith } = setup()
    expect(screen.queryByRole('button', { name: /Edit queued message/ })).not.toBeInTheDocument()
    expect(screen.getByText(item.text)).toHaveAttribute('title', 'Click to edit')
    await clickText()
    expect(screen.getByRole('textbox', { name: 'Edit queued message' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    rerenderWith({ compact: true })
    await clickText()
    expect(screen.getByRole('textbox', { name: 'Edit queued message' })).toBeInTheDocument()
  })

  it('tells the engine while the editor is open, and when it closes', async () => {
    const { onEditing } = setup()
    expect(onEditing).not.toHaveBeenCalled()
    await clickText()
    expect(onEditing).toHaveBeenLastCalledWith(7)
    await userEvent.keyboard('{Escape}')
    expect(onEditing).toHaveBeenLastCalledWith(null)
  })

  it('lets go of the queue when it goes away mid-edit', async () => {
    const { onEditing, unmount } = setup()
    await clickText()
    unmount()
    expect(onEditing).toHaveBeenLastCalledWith(null)
  })

  it('says why the next message is held back once the reply it waited for has ended', async () => {
    const { rerenderWith } = setup({ next: true, index: 0, busy: true })
    await clickText()
    expect(screen.getByText('Enter saves · Esc cancels')).toBeInTheDocument()
    rerenderWith({ next: true, index: 0, busy: false })
    expect(
      screen.getByText('The reply has ended. Save or Cancel sends this message.'),
    ).toBeInTheDocument()
    rerenderWith({ next: true, index: 0, busy: false, held: true })
    expect(screen.getByText('Enter saves · Esc cancels')).toBeInTheDocument()
    rerenderWith({ next: true, index: 0, busy: false, planning: true })
    expect(screen.getByText('Enter saves · Esc cancels')).toBeInTheDocument()
  })

  it('is never the one held back when it is not next', async () => {
    setup({ next: false, busy: false })
    await clickText()
    expect(screen.getByText('Enter saves · Esc cancels')).toBeInTheDocument()
  })

  it('edits in place: Enter saves, and nothing is reported when nothing changed', async () => {
    const { onEdit, row } = setup()
    await clickText()
    const box = screen.getByRole('textbox', { name: 'Edit queued message' })
    expect(box).toHaveFocus()
    expect(box).toHaveValue(item.text)
    await userEvent.keyboard('{Enter}')
    expect(onEdit).not.toHaveBeenCalled()
    expect(row()).toBeInTheDocument()
  })

  it('saves a changed message, from the keyboard or the Save button', async () => {
    const { onEdit } = setup()
    await clickText()
    await userEvent.type(screen.getByRole('textbox'), ' now{Enter}')
    expect(onEdit).toHaveBeenLastCalledWith(7, 'Summarise the renewal now')
    await clickText()
    await userEvent.clear(screen.getByRole('textbox'))
    await userEvent.type(screen.getByRole('textbox'), 'Different')
    await userEvent.click(button('Save'))
    expect(onEdit).toHaveBeenLastCalledWith(7, 'Different')
  })

  it('cancels an edit with Escape or the Cancel button, keeping the text', async () => {
    const { onEdit } = setup()
    await clickText()
    await userEvent.type(screen.getByRole('textbox'), ' extra{Escape}')
    expect(onEdit).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await clickText()
    expect(screen.getByRole('textbox')).toHaveValue(item.text)
    await userEvent.click(button('Cancel'))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('lets Shift+Enter be a new line while editing, and ignores other keys', async () => {
    const { onEdit } = setup()
    await clickText()
    await userEvent.type(screen.getByRole('textbox'), '{Shift>}{Enter}{/Shift}x')
    expect(screen.getByRole('textbox')).toHaveValue(`${item.text}\nx`)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('returns focus to the row once an edit is closed', async () => {
    const { row } = setup()
    await clickText()
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(row()).toHaveFocus())
  })

  it('follows a message rewritten from elsewhere while it is not being edited', () => {
    const { rerenderWith } = setup()
    rerenderWith({ item: { id: 7, text: 'Rewritten' } })
    expect(screen.getByText('Rewritten')).toBeInTheDocument()
  })
})

describe('QueueRow keys', () => {
  const press = (row: HTMLElement, key: string, extra = {}) =>
    fireEvent.keyDown(row, { key, ...extra })

  it('opens the editor on Enter', () => {
    const { row } = setup()
    press(row(), 'Enter')
    expect(screen.getByRole('textbox', { name: 'Edit queued message' })).toBeInTheDocument()
  })

  it('removes on Backspace or Delete', () => {
    const { row, onRemove } = setup()
    press(row(), 'Backspace')
    press(row(), 'Delete')
    expect(onRemove).toHaveBeenCalledTimes(2)
  })

  it('walks the queue with the arrows, and moves the message with Alt', () => {
    const { row, onFocusSibling, onMove } = setup()
    press(row(), 'ArrowUp')
    expect(onFocusSibling).toHaveBeenLastCalledWith(1, -1)
    press(row(), 'ArrowDown')
    expect(onFocusSibling).toHaveBeenLastCalledWith(1, 1)
    press(row(), 'ArrowUp', { altKey: true })
    expect(onMove).toHaveBeenLastCalledWith(7, 'up')
    press(row(), 'ArrowDown', { altKey: true })
    expect(onMove).toHaveBeenLastCalledWith(7, 'down')
  })

  it('lets go of focus on Escape, and ignores other keys', () => {
    const { row } = setup()
    row().focus()
    press(row(), 'Escape')
    expect(row()).not.toHaveFocus()
    press(row(), 'a')
  })

  it('leaves keys alone when they come from a control inside it', () => {
    const { onRemove } = setup()
    fireEvent.keyDown(button('Remove queued message 2'), { key: 'Backspace' })
    expect(onRemove).not.toHaveBeenCalled()
  })
})

describe('QueueRow dragging', () => {
  const transfer = (data: Record<string, string> = {}) => ({
    types: Object.keys(data),
    effectAllowed: '',
    setData: vi.fn((k: string, v: string) => (data[k] = v)),
    getData: (k: string) => data[k] ?? '',
    setDragImage: vi.fn(),
  })

  it('drags by its handle, carrying its id and showing the whole row', () => {
    const { row } = setup()
    const dataTransfer = transfer()
    fireEvent.dragStart(handle(), { dataTransfer })
    expect(handle()).toHaveAttribute('draggable', 'true')
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/queued-id', '7')
    expect(dataTransfer.effectAllowed).toBe('move')
    expect(dataTransfer.setDragImage).toHaveBeenCalledWith(row(), 16, 16)
  })

  it('is not draggable from anywhere but the handle, so the text is free to click', () => {
    const { row } = setup()
    expect(row()).not.toHaveAttribute('draggable')
    expect(screen.getByText(item.text)).not.toHaveAttribute('draggable')
  })

  it('drags where the browser gives no drag image to set', () => {
    setup()
    const { setDragImage: _unused, ...dataTransfer } = transfer()
    fireEvent.dragStart(handle(), { dataTransfer })
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/queued-id', '7')
  })

  it('shows the handle on the next row at rest, and on the others only when pointed at', () => {
    const { rerenderWith } = setup()
    expect(handle().parentElement).toHaveClass('opacity-0', 'group-hover/row:opacity-100')
    rerenderWith({ next: true, index: 0 })
    expect(handle().parentElement).toHaveClass('opacity-100')
  })

  it('accepts a queued message dragged over it, and lights up until it leaves', () => {
    const { row } = setup()
    fireEvent.dragOver(row(), { dataTransfer: transfer({ 'text/queued-id': '9' }) })
    expect(row()).toHaveClass('bg-chip')
    fireEvent.dragLeave(row())
    expect(row()).not.toHaveClass('bg-chip')
  })

  it('ignores something else dragged over it', () => {
    const { row } = setup()
    fireEvent.dragOver(row(), { dataTransfer: transfer({ Files: '' }) })
    expect(row()).not.toHaveClass('bg-chip')
  })

  it('moves the dragged message to its place when dropped, but not onto itself', () => {
    const { row, onMove } = setup()
    fireEvent.drop(row(), { dataTransfer: transfer({ 'text/queued-id': '9' }) })
    expect(onMove).toHaveBeenCalledWith(9, 1)
    fireEvent.drop(row(), { dataTransfer: transfer({ 'text/queued-id': '7' }) })
    fireEvent.drop(row(), { dataTransfer: transfer() })
    expect(onMove).toHaveBeenCalledTimes(1)
  })
})

describe('QueueRow menu', () => {
  const open = async () => userEvent.click(button('More options for queued message 2'))
  const menu = () => screen.queryByRole('menu')

  it('opens onto its first item, and closes on a second press', async () => {
    setup()
    await open()
    expect(menu()).toHaveAccessibleName('Options for queued message 2')
    expect(screen.getByRole('menuitem', { name: /^Edit/ })).toHaveFocus()
    await open()
    expect(menu()).not.toBeInTheDocument()
  })

  it('moves the message to the front, or down', async () => {
    const { onMove } = setup()
    await open()
    await userEvent.click(screen.getByRole('menuitem', { name: /Move to front/ }))
    expect(onMove).toHaveBeenLastCalledWith(7, 'front')
    await open()
    await userEvent.click(screen.getByRole('menuitem', { name: /Move down/ }))
    expect(onMove).toHaveBeenLastCalledWith(7, 'down')
  })

  it('cannot move the first to the front', async () => {
    setup({ index: 0, next: true })
    await userEvent.click(button('More options for queued message 1'))
    expect(screen.getByRole('menuitem', { name: /Move to front/ })).toBeDisabled()
  })

  it('cannot move the last one down', async () => {
    setup({ index: 2, total: 3 })
    await userEvent.click(button('More options for queued message 3'))
    expect(screen.getByRole('menuitem', { name: /Move down/ })).toBeDisabled()
  })

  it('copies the text', async () => {
    const write = vi.fn()
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: write },
    })
    setup()
    await open()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Copy text' }))
    expect(write).toHaveBeenCalledWith(item.text)
    Reflect.deleteProperty(navigator, 'clipboard')
  })

  it('copes where there is no clipboard', async () => {
    Reflect.deleteProperty(navigator, 'clipboard')
    setup()
    await open()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Copy text' }))
    expect(menu()).not.toBeInTheDocument()
  })

  it('offers Remove here only on the next row, where it has no button of its own', async () => {
    const { onRemove, rerenderWith } = setup()
    await open()
    expect(screen.queryByRole('menuitem', { name: /Remove/ })).not.toBeInTheDocument()
    await open()
    rerenderWith({ next: true, index: 0 })
    await userEvent.click(button('More options for queued message 1'))
    await userEvent.click(screen.getByRole('menuitem', { name: /Remove/ }))
    expect(onRemove).toHaveBeenCalledWith(7)
  })

  it('lists Edit, Copy text and, on the next row, Remove at full width', async () => {
    const { rerenderWith } = setup()
    await open()
    expect(screen.queryByRole('menuitem', { name: /Send now/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual([
      expect.stringContaining('Edit'),
      expect.stringContaining('Move to front'),
      expect.stringContaining('Move down'),
      expect.stringContaining('Copy text'),
    ])
    await open()
    rerenderWith({ next: true, index: 0 })
    await userEvent.click(button('More options for queued message 1'))
    expect(screen.getAllByRole('menuitem').at(-1)).toHaveTextContent('Remove')
  })

  it('opens the editor from Edit at full width', async () => {
    setup()
    await open()
    await userEvent.click(screen.getByRole('menuitem', { name: /^Edit/ }))
    expect(screen.getByRole('textbox', { name: 'Edit queued message' })).toBeInTheDocument()
    expect(menu()).not.toBeInTheDocument()
  })

  it('keeps Move to front and Move down for touch at full width, and always in compact', async () => {
    const { rerenderWith } = setup()
    await open()
    // The handle reorders for a mouse; the items are for a touch screen, where
    // the browser's own drag is unreliable and a drag alone fails WCAG 2.5.7.
    expect(screen.getByRole('menuitem', { name: /Move to front/ })).toHaveClass(
      'pointer-fine:hidden',
    )
    expect(screen.getByRole('menuitem', { name: /Move down/ })).toHaveClass('pointer-fine:hidden')
    await open()
    rerenderWith({ compact: true })
    await open()
    expect(screen.getByRole('menuitem', { name: /Move to front/ })).not.toHaveClass(
      'pointer-fine:hidden',
    )
    expect(screen.getByRole('menuitem', { name: /Move down/ })).not.toHaveClass(
      'pointer-fine:hidden',
    )
  })

  it('adds Send now to the menu in the compact size', async () => {
    const { onSendNow } = setup({ compact: true, next: true, index: 0 })
    await userEvent.click(button('More options for queued message 1'))
    expect(screen.getByRole('menuitem', { name: /^Edit/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('menuitem', { name: /Send now/ }))
    expect(onSendNow).toHaveBeenCalledWith(7)
  })

  it('starts an edit from the compact menu', async () => {
    setup({ compact: true })
    await userEvent.click(button('More options for queued message 2'))
    await userEvent.click(screen.getByRole('menuitem', { name: /^Edit/ }))
    expect(screen.getByRole('textbox', { name: 'Edit queued message' })).toBeInTheDocument()
  })

  it('walks its menu inside a shadow root', () => {
    const host = document.createElement('div')
    document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const mount = document.createElement('div')
    shadow.append(mount)
    const noop = () => {}
    const view = render(
      <ul>
        <QueueRow
          item={item}
          index={1}
          total={3}
          next={false}
          held={false}
          busy
          compact={false}
          minimized={false}
          onSendNow={noop}
          onEdit={noop}
          onEditing={noop}
          onMove={noop}
          onRemove={noop}
          onFocusSibling={noop}
          registerRef={noop}
        />
      </ul>,
      { container: mount },
    )
    try {
      fireEvent.click(shadow.querySelector('[aria-label="More options for queued message 2"]')!)
      const items = shadow.querySelectorAll('[role=menuitem]')
      expect(shadow.activeElement).toBe(items[0])
      fireEvent.keyDown(items[0], { key: 'ArrowDown' })
      expect(shadow.activeElement).toBe(items[1])
    } finally {
      view.unmount()
      host.remove()
    }
  })

  it('walks its items with the arrows, wrapping, without moving the row behind it', async () => {
    const { onFocusSibling } = setup()
    await open()
    const items = screen.getAllByRole('menuitem')
    expect(items[0]).toHaveFocus()
    fireEvent.keyDown(items[0], { key: 'ArrowDown' })
    expect(items[1]).toHaveFocus()
    fireEvent.keyDown(items[1], { key: 'ArrowUp' })
    fireEvent.keyDown(items[0], { key: 'ArrowUp' })
    expect(items[items.length - 1]).toHaveFocus()
    expect(onFocusSibling).not.toHaveBeenCalled()
  })

  it('closes on Escape with focus back on its button, and on Tab', async () => {
    setup()
    await open()
    fireEvent.keyDown(screen.getAllByRole('menuitem')[0], { key: 'Escape' })
    expect(menu()).not.toBeInTheDocument()
    expect(button('More options for queued message 2')).toHaveFocus()
    await open()
    fireEvent.keyDown(screen.getAllByRole('menuitem')[0], { key: 'Tab' })
    expect(menu()).not.toBeInTheDocument()
  })

  it('leaves other keys in the menu alone', async () => {
    setup()
    await open()
    fireEvent.keyDown(screen.getAllByRole('menuitem')[0], { key: 'a' })
    expect(menu()).toBeInTheDocument()
  })

  it('closes on a press outside, but not inside', async () => {
    setup()
    await open()
    fireEvent.mouseDown(screen.getByRole('menu'))
    expect(menu()).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(menu()).not.toBeInTheDocument()
  })

  it('has no menu button when folded', () => {
    setup({ minimized: true })
    expect(screen.queryByRole('button', { name: /More options/ })).not.toBeInTheDocument()
  })

  it('starts an edit from the menu’s own edit, closing the menu', async () => {
    setup({ compact: true })
    await userEvent.click(button('More options for queued message 2'))
    createEvent.click(screen.getByRole('menuitem', { name: /^Edit/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: /^Edit/ }))
    expect(menu()).not.toBeInTheDocument()
  })
})

describe('QueueRow and Escape', () => {
  it('claims the press that leaves the row, so nothing around it takes it too', () => {
    const { row } = setup()
    // `false` is a press the row called `preventDefault` on.
    expect(fireEvent.keyDown(row(), { key: 'Escape' })).toBe(false)
  })
})
