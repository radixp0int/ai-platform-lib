import { fireEvent, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useOutsidePress } from './useOutsidePress'

function Box({ active, onOutside }: { active: boolean; onOutside: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useOutsidePress(active, () => [ref.current], onOutside)
  return (
    <>
      <div ref={ref}>
        <button>inside</button>
      </div>
      <button>outside</button>
    </>
  )
}

describe('useOutsidePress', () => {
  it('reports a press outside, and not one inside', () => {
    const onOutside = vi.fn()
    render(<Box active onOutside={onOutside} />)
    fireEvent.pointerDown(screen.getByText('inside'))
    expect(onOutside).not.toHaveBeenCalled()
    fireEvent.pointerDown(screen.getByText('outside'))
    expect(onOutside).toHaveBeenCalledOnce()
  })

  it('listens only while active', () => {
    const onOutside = vi.fn()
    const { rerender } = render(<Box active={false} onOutside={onOutside} />)
    fireEvent.pointerDown(screen.getByText('outside'))
    rerender(<Box active onOutside={onOutside} />)
    rerender(<Box active={false} onOutside={onOutside} />)
    fireEvent.pointerDown(screen.getByText('outside'))
    expect(onOutside).not.toHaveBeenCalled()
  })
})
