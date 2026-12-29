import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ResizableColumn } from './resizable-column'

afterEach(() => window.localStorage.clear())

/** Lays out the column's parent as 1000px wide, starting at the left edge. */
function layout(parent: HTMLElement) {
  parent.getBoundingClientRect = () =>
    ({ left: 0, right: 1000, width: 1000, top: 0, bottom: 0, height: 0 }) as DOMRect
}

function setup(props: Partial<Parameters<typeof ResizableColumn>[0]> = {}) {
  const { container } = render(
    <div>
      <ResizableColumn initial={400} aria-label="Resize reference" {...props}>
        <p>Reference</p>
      </ResizableColumn>
    </div>,
  )
  layout(container.firstElementChild as HTMLElement)
  return {
    handle: screen.getByRole('separator', { name: 'Resize reference' }),
    column: screen.getByText('Reference').parentElement!,
  }
}

describe('ResizableColumn', () => {
  it('starts at its initial width', () => {
    expect(setup().column.style.width).toBe('400px')
  })

  it('follows the pointer while dragged, keeping the sibling its minimum', () => {
    const { handle, column } = setup({ minWidth: 200, minRemainder: 300 })
    fireEvent.pointerDown(handle)
    fireEvent.pointerMove(window, { clientX: 600 })
    expect(column.style.width).toBe('400px')
    fireEvent.pointerMove(window, { clientX: 100 })
    expect(column.style.width).toBe('700px')
    fireEvent.pointerMove(window, { clientX: 950 })
    expect(column.style.width).toBe('200px')
    fireEvent.pointerUp(window)
  })

  it('keeps the width it was left at when given a storage key', () => {
    const { handle } = setup({ storageKey: 'ref-width' })
    fireEvent.pointerDown(handle)
    fireEvent.pointerMove(window, { clientX: 500 })
    fireEvent.pointerUp(window)
    expect(window.localStorage.getItem('ref-width')).toBe('500')
  })

  it('is resized from the keyboard, the left arrow widening it, and kept', () => {
    const { handle, column } = setup({ storageKey: 'ref-width', minWidth: 200 })
    expect(handle).toHaveAttribute('tabindex', '0')
    expect(handle).toHaveAttribute('aria-valuenow', '400')
    fireEvent.keyDown(handle, { key: 'ArrowLeft' })
    expect(column.style.width).toBe('416px')
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(column.style.width).toBe('384px')
    fireEvent.keyDown(handle, { key: 'Home' })
    expect(column.style.width).toBe('200px')
    expect(handle).toHaveAttribute('aria-valuenow', '200')
    expect(window.localStorage.getItem('ref-width')).toBe('200')
  })
})
