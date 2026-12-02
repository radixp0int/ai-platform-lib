import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Popover } from './popover'
import type { PopoverProps } from './types'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

type Props = Partial<Omit<PopoverProps, 'anchor'>>

function Host({ rect, ...props }: Props & { rect?: Partial<DOMRect> }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  if (anchor && rect) {
    anchor.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, ...rect }) as DOMRect
  }
  return (
    <>
      <button type="button" ref={setAnchor}>
        Anchor
      </button>
      <Popover anchor={anchor} open onClose={() => {}} label="Tenants" width={200} {...props}>
        <p>Inside</p>
      </Popover>
    </>
  )
}

const panel = () => screen.getByRole('dialog', { name: 'Tenants' })

describe('Popover', () => {
  it('shows nothing while closed', () => {
    render(<Host open={false} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows a dialog named by its label, at its width, holding its children', () => {
    render(<Host />)
    expect(panel()).toHaveTextContent('Inside')
    expect(panel()).toHaveStyle({ width: '200px', position: 'fixed' })
  })

  it('can be a menu, and takes a class', () => {
    render(<Host role="menu" className="mine" label="Actions" />)
    expect(screen.getByRole('menu', { name: 'Actions' })).toHaveClass('mine')
  })

  it('shows nothing before its anchor is there', () => {
    render(
      <Popover anchor={null} open onClose={() => {}} label="Tenants" width={200}>
        x
      </Popover>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('Popover placement', () => {
  // The window is 1024 × 768 in jsdom.
  const rect = { left: 100, right: 180, top: 50, bottom: 80 }

  it('hangs below the anchor, from its left edge', () => {
    render(<Host rect={rect} />)
    expect(panel()).toHaveStyle({ left: '100px', top: '86px', visibility: 'visible' })
  })

  it('lines up with the anchor’s right edge for `end`, never past the window’s left', () => {
    render(<Host rect={rect} align="end" />)
    expect(panel()).toHaveStyle({ left: '8px', top: '86px' })
  })

  it('lines up with the right edge when there is room', () => {
    render(<Host rect={{ ...rect, left: 400, right: 480 }} align="end" />)
    expect(panel()).toHaveStyle({ left: '280px' })
  })

  it('stays inside the window at the right', () => {
    render(<Host rect={{ ...rect, left: 1000, right: 1060 }} />)
    expect(panel()).toHaveStyle({ left: '816px' })
  })

  it('opens beside the anchor for `side`, level with its top', () => {
    render(<Host rect={rect} align="side" />)
    expect(panel()).toHaveStyle({ left: '186px', top: '50px' })
  })

  it('keeps a side panel inside the window too', () => {
    render(<Host rect={{ ...rect, left: 1000, right: 1060 }} align="side" />)
    expect(panel()).toHaveStyle({ left: '816px' })
  })

  it('rises above the anchor for `above`, from its left edge', () => {
    render(<Host rect={rect} align="above" />)
    expect(panel()).toHaveStyle({ left: '100px', bottom: '724px' })
    expect(panel().style.top).toBe('')
  })

  it('rises from the anchor’s right edge for `above-end`', () => {
    render(<Host rect={{ ...rect, left: 400, right: 480 }} align="above-end" />)
    expect(panel()).toHaveStyle({ left: '280px', bottom: '724px' })
  })

  it('places itself again when the window is resized', () => {
    render(<Host rect={{ ...rect, left: 900, right: 960 }} />)
    expect(panel()).toHaveStyle({ left: '816px' })
    vi.stubGlobal('innerWidth', 2000)
    fireEvent(window, new Event('resize'))
    expect(panel()).toHaveStyle({ left: '900px' })
  })
})

describe('Popover dismissal', () => {
  it('closes on a press outside, and not on one inside or on the anchor', () => {
    const onClose = vi.fn()
    render(<Host onClose={onClose} />)
    fireEvent.mouseDown(screen.getByText('Inside'))
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Anchor' }))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.mouseDown(document.body)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes on Escape and gives focus back to the anchor', () => {
    const onClose = vi.fn()
    render(<Host onClose={onClose} />)
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Anchor' })).toHaveFocus()
  })

  it('listens for nothing while closed', () => {
    const onClose = vi.fn()
    render(<Host open={false} onClose={onClose} />)
    fireEvent.mouseDown(document.body)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })
})
