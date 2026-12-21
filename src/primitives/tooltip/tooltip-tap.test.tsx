import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Tooltip } from './tooltip'

// Same clock as tooltip.test.tsx: the delay is a timeout, so it is faked.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
})

const button = () => screen.getByRole('button')
const tip = () => screen.queryByRole('tooltip')

function tap(element: Element, pointerType = 'touch') {
  fireEvent.pointerDown(element, { pointerType })
  fireEvent.click(element)
}

function setup(tapToOpen: boolean) {
  return render(
    <>
      <Tooltip tapToOpen={tapToOpen} content="What it means">
        <button type="button">About</button>
      </Tooltip>
      <p>Elsewhere</p>
    </>,
  )
}

describe('Tooltip tapToOpen', () => {
  it('opens on a touch tap, and closes on a second tap', () => {
    setup(true)
    tap(button())
    expect(tip()).toHaveTextContent('What it means')
    tap(button())
    expect(tip()).toBeNull()
  })

  it('opens on a pen tap', () => {
    setup(true)
    tap(button(), 'pen')
    expect(tip()).not.toBeNull()
  })

  it('closes on a press anywhere else', () => {
    setup(true)
    tap(button())
    act(() => {
      fireEvent.pointerDown(screen.getByText('Elsewhere'), { pointerType: 'touch' })
    })
    expect(tip()).toBeNull()
  })

  it('does not open for a mouse click, which has hover for this', () => {
    setup(true)
    tap(button(), 'mouse')
    expect(tip()).toBeNull()
  })

  it('does nothing on a tap unless asked', () => {
    setup(false)
    tap(button())
    expect(tip()).toBeNull()
  })
})
