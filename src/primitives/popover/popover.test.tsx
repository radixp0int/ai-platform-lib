import { useState, type ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Popover } from './popover'
import { Select } from '../select'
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
      <Popover anchor={anchor} open onOpenChange={() => {}} label="Tenants" width={200} {...props}>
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
      <Popover anchor={null} open onOpenChange={() => {}} label="Tenants" width={200}>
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
    render(<Host onOpenChange={onClose} />)
    fireEvent.mouseDown(screen.getByText('Inside'))
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Anchor' }))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.mouseDown(document.body)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('treats a nested portalled popover as inside and Escape closes only the inner one', () => {
    function Nested() {
      const [outerAnchor, setOuterAnchor] = useState<HTMLElement | null>(null)
      const [innerAnchor, setInnerAnchor] = useState<HTMLElement | null>(null)
      const [outer, setOuter] = useState(true)
      const [inner, setInner] = useState(false)
      return (
        <>
          <button ref={setOuterAnchor}>Anchor</button>
          <Popover
            anchor={outerAnchor}
            open={outer}
            onOpenChange={() => setOuter(false)}
            label="Outer"
            width={200}
          >
            <button ref={setInnerAnchor} onClick={() => setInner(true)}>
              Open inner
            </button>
            <Popover
              anchor={innerAnchor}
              open={inner}
              onOpenChange={() => setInner(false)}
              label="Inner"
              width={200}
            >
              <button>Inside inner</button>
            </Popover>
          </Popover>
        </>
      )
    }
    render(<Nested />)
    fireEvent.click(screen.getByRole('button', { name: 'Open inner' }))
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Inside inner' }))
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Inside inner' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Inner' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBeInTheDocument()
  })

  it('keeps the outer popover open when Escape closes a nested select', () => {
    const onClose = vi.fn()
    function Nested() {
      const [anchor, setAnchor] = useState<HTMLElement | null>(null)
      const [value, setValue] = useState('a')
      return (
        <>
          <button ref={setAnchor}>Anchor</button>
          <Popover anchor={anchor} open onOpenChange={onClose} label="Outer" width={200}>
            <Select
              label="Choice"
              value={value}
              onValueChange={(next) => setValue(String(next))}
              options={[{ value: 'a', label: 'Alpha' }]}
            />
          </Popover>
        </>
      )
    }
    render(<Nested />)
    fireEvent.click(screen.getByRole('combobox', { name: 'Choice' }))
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Choice' }), { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBeInTheDocument()
  })

  it('closes on Escape and gives focus back to the anchor', () => {
    const onClose = vi.fn()
    render(<Host onOpenChange={onClose} />)
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Anchor' })).toHaveFocus()
  })

  it('gives focus back to the first control inside an anchor that is only a wrapper', () => {
    function Wrapped() {
      const [anchor, setAnchor] = useState<HTMLElement | null>(null)
      return (
        <>
          <div ref={setAnchor}>
            <button type="button">Custom</button>
          </div>
          <Popover anchor={anchor} open onOpenChange={() => {}} label="Dates" width={200}>
            <button type="button">Apply</button>
          </Popover>
        </>
      )
    }
    render(<Wrapped />)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Custom' })).toHaveFocus()
  })

  it('listens for nothing while closed', () => {
    const onClose = vi.fn()
    render(<Host open={false} onOpenChange={onClose} />)
    fireEvent.mouseDown(document.body)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })
})

// A host that opens and closes the panel the way a real one does, with
// controls before and after the anchor so Tab has somewhere to go.
function Toggle({ children }: { children?: ReactNode }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button">Before</button>
      <button type="button" ref={setAnchor} onClick={() => setOpen((was) => !was)}>
        Anchor
      </button>
      <button type="button">After</button>
      <Popover
        anchor={anchor}
        open={open}
        onOpenChange={() => setOpen(false)}
        label="Tenants"
        width={200}
      >
        {children ?? (
          <>
            <button type="button">First</button>
            <button type="button" tabIndex={-1}>
              Skipped
            </button>
            <button type="button" disabled>
              Disabled
            </button>
            <button type="button" onClick={() => setOpen(false)}>
              Last
            </button>
          </>
        )}
      </Popover>
    </>
  )
}

describe('Popover focus', () => {
  const button = (name: string) => screen.getByRole('button', { name })
  const openIt = () => {
    button('Anchor').focus()
    fireEvent.click(button('Anchor'))
  }

  it('moves focus to the first control when it opens', () => {
    render(<Toggle />)
    openIt()
    expect(button('First')).toHaveFocus()
  })

  it('leaves focus on a control that took it itself', () => {
    render(
      <Toggle>
        <button type="button">First</button>
        <input aria-label="Find a tenant" autoFocus />
      </Toggle>,
    )
    openIt()
    expect(screen.getByRole('textbox', { name: 'Find a tenant' })).toHaveFocus()
  })

  it('focuses the panel itself when it holds no control', () => {
    render(<Toggle>Nothing to press</Toggle>)
    openIt()
    expect(panel()).toHaveFocus()
  })

  it('closes on Tab past the last control and hands focus to the anchor', () => {
    render(<Toggle />)
    openIt()
    button('Last').focus()
    const tab = fireEvent.keyDown(button('Last'), { key: 'Tab' })
    // Not prevented: the browser goes on from the anchor to its next neighbour.
    expect(tab).toBe(true)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button('Anchor')).toHaveFocus()
  })

  it('closes on Tab from a panel that holds no control', () => {
    render(<Toggle>Nothing to press</Toggle>)
    openIt()
    fireEvent.keyDown(panel(), { key: 'Tab' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button('Anchor')).toHaveFocus()
  })

  it('closes on Shift+Tab from the first control and stops on the anchor', () => {
    render(<Toggle />)
    openIt()
    const tab = fireEvent.keyDown(button('First'), { key: 'Tab', shiftKey: true })
    expect(tab).toBe(false)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button('Anchor')).toHaveFocus()
  })

  it('stays open while Tab moves between its own controls', () => {
    render(<Toggle />)
    openIt()
    fireEvent.keyDown(button('First'), { key: 'Tab' })
    button('Last').focus()
    fireEvent.keyDown(button('Last'), { key: 'Tab', shiftKey: true })
    fireEvent.keyDown(button('Last'), { key: 'a' })
    expect(panel()).toBeInTheDocument()
  })

  it('gives focus back to the anchor when a choice inside closes it', () => {
    render(<Toggle />)
    openIt()
    button('Last').focus()
    fireEvent.click(button('Last'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button('Anchor')).toHaveFocus()
  })

  it('leaves focus where a press outside put it', () => {
    render(<Toggle />)
    openIt()
    fireEvent.mouseDown(button('After'))
    button('After').focus()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button('After')).toHaveFocus()
  })
})

describe('Popover in a shadow root', () => {
  // The chat widget: there `document.activeElement` is only ever the host.
  function setup(children?: ReactNode) {
    const host = document.body.appendChild(document.createElement('div'))
    const shadow = host.attachShadow({ mode: 'open' })
    const container = shadow.appendChild(document.createElement('div'))
    const view = render(<Toggle>{children}</Toggle>, { container, baseElement: host })
    const button = (name: string) =>
      [...shadow.querySelectorAll('button')].find((b) => b.textContent === name)!
    const openIt = () => {
      button('Anchor').focus()
      fireEvent.click(button('Anchor'))
    }
    const done = () => {
      view.unmount()
      host.remove()
    }
    return { shadow, button, openIt, done }
  }

  it('gives focus back to the anchor when a choice inside closes it', () => {
    const { shadow, button, openIt, done } = setup()
    openIt()
    expect(shadow.activeElement).toBe(button('First'))
    button('Last').focus()
    fireEvent.click(button('Last'))
    expect(shadow.activeElement).toBe(button('Anchor'))
    done()
  })

  it('does the same when a child took focus itself', () => {
    const { shadow, button, openIt, done } = setup(
      <button type="button" autoFocus>
        Mine
      </button>,
    )
    openIt()
    expect(shadow.activeElement).toBe(button('Mine'))
    fireEvent.keyDown(button('Mine'), { key: 'Tab' })
    expect(shadow.activeElement).toBe(button('Anchor'))
    done()
  })

  it('leaves focus where a press outside put it', () => {
    const { shadow, button, openIt, done } = setup()
    openIt()
    fireEvent.mouseDown(button('After'))
    button('After').focus()
    expect(shadow.activeElement).toBe(button('After'))
    done()
  })
})

describe('Popover when the page scrolls', () => {
  it('follows its anchor', () => {
    const rect = { top: 400, bottom: 420 }
    render(<Host rect={rect} />)
    const panel = screen.getByRole('dialog', { name: 'Tenants' })
    const before = parseFloat(panel.style.top)
    rect.top -= 250
    rect.bottom -= 250
    fireEvent.scroll(document)
    expect(parseFloat(panel.style.top)).toBe(before - 250)
  })
})
