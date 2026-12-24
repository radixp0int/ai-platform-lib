import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ContentWidthToggle } from './content-width-toggle'

describe('ContentWidthToggle', () => {
  it('is named for what a press does, and asks for the other width', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<ContentWidthToggle value="standard" onValueChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Wide content · every page' }))
    expect(onChange).toHaveBeenLastCalledWith('wide')

    rerender(<ContentWidthToggle value="wide" onValueChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Standard width · every page' }))
    expect(onChange).toHaveBeenLastCalledWith('standard')
  })

  it('lets the host take over the press', async () => {
    const onChange = vi.fn()
    render(
      <ContentWidthToggle
        value="standard"
        onValueChange={onChange}
        widenLabel="Widen"
        onClick={(event) => event.preventDefault()}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Widen' }))
    expect(onChange).not.toHaveBeenCalled()
  })
})
