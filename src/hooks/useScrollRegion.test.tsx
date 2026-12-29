import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useScrollRegion } from './useScrollRegion'

afterEach(() => vi.restoreAllMocks())

/** jsdom lays nothing out: every box is `height` tall with `content` to show. */
function sized(height: number, content: number) {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(height)
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(content)
}

function Box({ control = false }: { control?: boolean }) {
  const region = useScrollRegion({ 'aria-label': 'Log' })
  return (
    <div {...region} data-testid="box">
      <p>Lines</p>
      {control && <button type="button">Open</button>}
    </div>
  )
}

describe('useScrollRegion', () => {
  it('makes a box that scrolls, with nothing to Tab to, a named stop', () => {
    sized(100, 300)
    render(<Box />)
    expect(screen.getByRole('group', { name: 'Log' })).toHaveAttribute('tabindex', '0')
  })

  it('leaves a box with a control in it alone: Tab already gets in', () => {
    sized(100, 300)
    render(<Box control />)
    expect(screen.getByTestId('box')).not.toHaveAttribute('tabindex')
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })

  it('leaves a box that shows all it holds alone', () => {
    sized(100, 100)
    render(<Box />)
    expect(screen.getByTestId('box')).not.toHaveAttribute('tabindex')
  })

  it('gives the stop up once a control arrives', async () => {
    sized(100, 300)
    const { rerender } = render(<Box />)
    rerender(<Box control />)
    await vi.waitFor(() => expect(screen.getByTestId('box')).not.toHaveAttribute('tabindex'))
  })
})
