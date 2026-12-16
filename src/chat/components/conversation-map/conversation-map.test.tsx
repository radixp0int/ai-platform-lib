import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MapTurn } from '../../engine/conversation-map'
import { CornerMap } from './corner-map'
import { DEFAULT_MAP_LABELS, metaOf, timeOf } from './labels'
import { MiniPage } from './mini-page'
import { OutlineDock, OutlineHandle } from './outline-map'
import type { MapGeometry, MapViewProps } from './types'

const turns: MapTurn[] = [
  { id: 1, question: 'What renews soon?', kind: 'table', shapes: ['p', 'table'] },
  { id: 2, question: 'Show me the trend', kind: 'chart', shapes: ['p', 'chart'] },
  { id: 3, question: 'Write the query', kind: 'code', shapes: ['code'] },
]
const geometry: MapGeometry = {
  tops: [0, 1000, 2000],
  scrollTop: 1000,
  viewHeight: 800,
  scrollHeight: 3000,
}

function view(over: Partial<MapViewProps> = {}): MapViewProps {
  return {
    turns,
    geometry,
    current: 1,
    onJump: vi.fn(),
    onScrub: vi.fn(),
    labels: DEFAULT_MAP_LABELS,
    ...over,
  }
}

beforeEach(() => {
  // A synthetic pointer is never active, so jsdom's own pointer capture throws.
  Element.prototype.setPointerCapture = vi.fn()
})

describe('labels', () => {
  it('writes the line under a question, with a time when there is one', () => {
    expect(metaOf({ kind: 'chart' }, DEFAULT_MAP_LABELS)).toBe('Chart')
    expect(timeOf(undefined)).toBeUndefined()
    expect(metaOf({ kind: 'code', at: 0 }, DEFAULT_MAP_LABELS)).toMatch(/ · Code$/)
  })
})

describe('OutlineDock', () => {
  it('lists every question, marks the current one, and jumps on click', async () => {
    const props = view()
    render(<OutlineDock {...props} onMinimize={vi.fn()} />)
    expect(screen.getByText('3 questions · pick one to jump')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: /Show me the trend/ }).getAttribute('aria-current'),
    ).toBe('step')
    await userEvent.click(screen.getByRole('button', { name: /Write the query/ }))
    expect(props.onJump).toHaveBeenCalledWith(2)
  })

  it('folds on its minus, and the handle brings it back', async () => {
    const onMinimize = vi.fn()
    const onClick = vi.fn()
    render(
      <>
        <OutlineDock {...view()} onMinimize={onMinimize} />
        <OutlineHandle label="Show the outline" onClick={onClick} />
      </>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Minimize the outline' }))
    await userEvent.click(screen.getByRole('button', { name: 'Show the outline' }))
    expect(onMinimize).toHaveBeenCalledOnce()
    expect(onClick).toHaveBeenCalledOnce()
  })
})

describe('MiniPage', () => {
  it('steps between questions with the arrow keys', async () => {
    const props = view()
    render(<MiniPage {...props} />)
    screen.getByRole('group', { name: 'Conversation map' }).focus()
    await userEvent.keyboard('{ArrowUp}{ArrowDown}{Home}{End}')
    expect(vi.mocked(props.onJump).mock.calls.map((c) => c[0])).toEqual([0, 2, 0, 2])
  })

  it('scrolls to where it is pressed, and follows a drag', () => {
    const props = view()
    render(<MiniPage {...props} />)
    const page = screen.getByRole('group', { name: 'Conversation map' })
    page.getBoundingClientRect = () => ({ top: 0, height: 100 }) as DOMRect
    fireEvent.pointerDown(page, { clientY: 25 })
    fireEvent.pointerMove(page, { clientY: 50 })
    fireEvent.pointerUp(page)
    fireEvent.pointerMove(page, { clientY: 80 })
    expect(vi.mocked(props.onScrub).mock.calls).toEqual([[0.25], [0.5, true]])
  })

  it('names the turn under the pointer', () => {
    render(<MiniPage {...view()} />)
    const page = screen.getByRole('group', { name: 'Conversation map' })
    page.getBoundingClientRect = () => ({ top: 0, height: 100 }) as DOMRect
    fireEvent.pointerMove(page, { clientY: 40 })
    expect(screen.getByRole('tooltip').textContent).toContain('Question 2 of 3')
    expect(screen.getByRole('tooltip').textContent).toContain('Show me the trend')
    expect(screen.getByRole('tooltip').textContent).toContain('Answer: chart')
    fireEvent.pointerLeave(page)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('opens the question card toward the chat, away from the right edge', () => {
    render(<MiniPage {...view()} />)
    const page = screen.getByRole('group', { name: 'Conversation map' })
    page.getBoundingClientRect = () => ({ top: 0, height: 100 }) as DOMRect
    fireEvent.pointerMove(page, { clientY: 40 })
    expect(screen.getByRole('tooltip')).toHaveClass('right-full')
    expect(screen.getByRole('tooltip')).not.toHaveClass('left-full')
  })
})

function Corner() {
  const [pinned, setPinned] = useState(false)
  return <CornerMap {...view()} pinned={pinned} onPinnedChange={setPinned} />
}

describe('CornerMap', () => {
  const handle = () => screen.getByRole('button', { name: /Conversation map/ })

  it('opens a preview on hover and closes it when the pointer leaves', () => {
    render(<Corner />)
    expect(screen.queryByText('Click to keep open')).toBeNull()
    const group = screen.getByRole('group', { name: 'Conversation map' })
    fireEvent.pointerEnter(group)
    expect(screen.getByText('Click to keep open')).toBeTruthy()
    fireEvent.pointerLeave(group)
    expect(screen.queryByText('Click to keep open')).toBeNull()
  })

  it('hangs its open map from the handle’s right edge, so it stays on screen', () => {
    render(<Corner />)
    fireEvent.focus(handle())
    const panel = screen.getByText('Click to keep open').parentElement!.parentElement!
    expect(panel).toHaveClass('right-0')
    expect(panel).not.toHaveClass('left-0')
  })

  it('stays open on click, until its minus is pressed', async () => {
    render(<Corner />)
    await userEvent.click(handle())
    fireEvent.pointerLeave(screen.getAllByRole('group', { name: 'Conversation map' })[0]!)
    expect(handle().getAttribute('aria-pressed')).toBe('true')
    await userEvent.click(screen.getByRole('button', { name: 'Minimize the conversation map' }))
    expect(handle().getAttribute('aria-pressed')).toBe('false')
  })

  it('folds on Escape and stays folded until the pointer has left', async () => {
    render(<Corner />)
    const group = screen.getAllByRole('group', { name: 'Conversation map' })[0]!
    await userEvent.click(handle())
    await userEvent.keyboard('{Escape}')
    expect(handle().getAttribute('aria-pressed')).toBe('false')
    expect(screen.queryByText('Click to keep open')).toBeNull()
    fireEvent.pointerEnter(group)
    expect(screen.queryByText('Click to keep open')).toBeNull()
    fireEvent.pointerLeave(group)
    fireEvent.pointerEnter(group)
    expect(screen.getByText('Click to keep open')).toBeTruthy()
  })

  it('opens on keyboard focus too', () => {
    render(<Corner />)
    fireEvent.focus(handle())
    expect(screen.getByText('Click to keep open')).toBeTruthy()
  })
})

describe('MiniPage drawings and keys', () => {
  it('draws every kind of block, and ignores keys it does not use', async () => {
    const shapes = ['p', 'quote', 'table', 'list', 'chart', 'code'] as const
    const props = view({
      turns: [{ id: 1, question: 'Everything', kind: 'chart', shapes: [...shapes] }],
      geometry: { tops: [0], scrollTop: 0, viewHeight: 800, scrollHeight: 3000 },
      current: 0,
    })
    const { container } = render(<MiniPage {...props} />)
    // One bubble and one span per shape, drawn inside the turn's block.
    expect(container.querySelectorAll('[aria-hidden] > span > span')).toHaveLength(shapes.length)
    screen.getByRole('group', { name: 'Conversation map' }).focus()
    await userEvent.keyboard('{Enter}a')
    expect(props.onJump).not.toHaveBeenCalled()
  })

  it('stops a drag when the pointer is cancelled', () => {
    const props = view()
    render(<MiniPage {...props} />)
    const page = screen.getByRole('group', { name: 'Conversation map' })
    page.getBoundingClientRect = () => ({ top: 0, height: 100 }) as DOMRect
    fireEvent.pointerDown(page, { clientY: 10 })
    fireEvent.pointerCancel(page)
    fireEvent.pointerMove(page, { clientY: 60 })
    expect(vi.mocked(props.onScrub).mock.calls).toEqual([[0.1]])
  })
})

describe('OutlineDock follows the turn being read', () => {
  /** jsdom lays nothing out: the list is 100px tall and each row says where it is. */
  function dock(current: number, rowTop: number, rowBottom: number) {
    const rect = (top: number, bottom: number) => () => ({ top, bottom }) as DOMRect
    const original = HTMLElement.prototype.getBoundingClientRect
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this.getAttribute('aria-current') === 'step') return rect(rowTop, rowBottom)()
      if (this.classList.contains('overflow-y-auto')) return rect(0, 100)()
      return original.call(this)
    }
    const { container } = render(<OutlineDock {...view({ current })} onMinimize={vi.fn()} />)
    HTMLElement.prototype.getBoundingClientRect = original
    return container.querySelector<HTMLElement>('.overflow-y-auto')!
  }

  it('scrolls the list down when the row is below its edge', () => {
    expect(dock(1, 80, 140).scrollTop).toBe(56)
  })

  it('scrolls the list up when the row is above its edge', () => {
    // A browser clamps this at the top; jsdom keeps the number it was given.
    expect(dock(1, -40, 10).scrollTop).toBe(-56)
  })

  it('leaves it alone when the row is in view', () => {
    expect(dock(1, 20, 60).scrollTop).toBe(0)
  })
})
