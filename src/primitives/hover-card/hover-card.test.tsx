import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HoverCard } from './hover-card'
import type { HoverCardProps } from './types'

afterEach(() => vi.restoreAllMocks())

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
  }) as DOMRect

function Host({ at, ...props }: Partial<Omit<HoverCardProps, 'anchor'>> & { at?: DOMRect }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  if (anchor && at) anchor.getBoundingClientRect = () => at
  return (
    <>
      <span ref={setAnchor}>anchor</span>
      <HoverCard anchor={anchor} open {...props}>
        <p>Card body</p>
      </HoverCard>
    </>
  )
}

// The layer is the 1024 × 768 window, and the card is 100px tall.
function measure() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.style.position === 'fixed' ? rect(0, 0, 1024, 768) : rect(0, 0, 0, 0)
  })
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.style.position === 'absolute' ? 100 : 0
  })
}
const card = () => screen.getByText('Card body').parentElement!.parentElement!

describe('HoverCard', () => {
  it('shows nothing while closed', () => {
    render(
      <HoverCard anchor={document.body} open={false}>
        <p>Card body</p>
      </HoverCard>,
    )
    expect(screen.queryByText('Card body')).not.toBeInTheDocument()
  })

  it('shows nothing before its anchor is there', () => {
    render(
      <HoverCard anchor={null} open>
        <p>Card body</p>
      </HoverCard>,
    )
    expect(screen.queryByText('Card body')).not.toBeInTheDocument()
  })

  it('shows its content in a layer outside the page’s own tree, and fades it in', async () => {
    render(<Host />)
    const body = screen.getByText('Card body')
    expect(body.closest('[data-chat-overlay-layer]')).not.toBeNull()
    await waitFor(() => expect(body.parentElement).toHaveClass('opacity-100'))
  })

  it('reports the pointer arriving on it and leaving it', () => {
    const onPointerEnter = vi.fn()
    const onPointerLeave = vi.fn()
    render(<Host onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} />)
    fireEvent.pointerEnter(card())
    fireEvent.pointerLeave(card())
    expect(onPointerEnter).toHaveBeenCalledTimes(1)
    expect(onPointerLeave).toHaveBeenCalledTimes(1)
  })

  it('sits above its anchor, centred on it, when there is room', () => {
    measure()
    render(<Host at={rect(400, 300, 40, 20)} />)
    expect(card().style.transform).toBe('translate3d(240px, 192px, 0px)')
    expect(card().style.visibility).toBe('visible')
    expect(card().style.width).toBe('360px')
  })

  it('goes below when there is no room above', () => {
    measure()
    render(<Host at={rect(400, 20, 40, 20)} />)
    expect(card().style.transform).toBe('translate3d(240px, 48px, 0px)')
  })

  it('stays inside the window at either side', () => {
    measure()
    const left = render(<Host at={rect(0, 300, 20, 20)} />)
    expect(card().style.transform).toBe('translate3d(8px, 192px, 0px)')
    left.unmount()
    render(<Host at={rect(1000, 300, 20, 20)} />)
    expect(card().style.transform).toBe('translate3d(656px, 192px, 0px)')
  })

  it('is no wider than it is told to be, nor than the window leaves room for', () => {
    measure()
    const { unmount } = render(<Host at={rect(400, 300, 40, 20)} maxWidth={200} />)
    expect(card().style.width).toBe('200px')
    unmount()
    vi.stubGlobal('innerWidth', 300)
    render(<Host at={rect(100, 300, 40, 20)} />)
    expect(card().style.width).toBe('284px')
    vi.unstubAllGlobals()
  })

  it('caps the height of what is inside it', () => {
    measure()
    render(<Host at={rect(400, 300, 40, 20)} maxHeight={120} />)
    expect(card().style.getPropertyValue('--hover-card-max-h')).toBe('120px')
  })

  it('stops drawing when it is closed again', () => {
    const { rerender } = render(<Host />)
    expect(screen.getByText('Card body')).toBeInTheDocument()
    rerender(<Host open={false} />)
    expect(screen.queryByText('Card body')).not.toBeInTheDocument()
  })
})
