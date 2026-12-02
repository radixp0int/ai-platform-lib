import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RadioGroup, RadioGroupItem } from './radio-group'

const items = (
  <>
    <label>
      <RadioGroupItem value="a" /> Alpha
    </label>
    <label>
      <RadioGroupItem value="b" /> Beta
    </label>
  </>
)

describe('RadioGroup', () => {
  it('is a vertical radiogroup unless told otherwise', () => {
    render(<RadioGroup name="plan">{items}</RadioGroup>)
    const group = screen.getByRole('radiogroup')
    expect(group).toHaveAttribute('aria-orientation', 'vertical')
    expect(group).toHaveClass('flex-col')
    expect(group).not.toHaveAttribute('aria-disabled')
  })

  it('can run across, and takes a class and attributes', () => {
    render(
      <RadioGroup name="plan" orientation="horizontal" className="mine" aria-label="Plan">
        {items}
      </RadioGroup>,
    )
    const group = screen.getByRole('radiogroup', { name: 'Plan' })
    expect(group).toHaveAttribute('aria-orientation', 'horizontal')
    expect(group).toHaveClass('flex-row', 'mine')
  })

  it('gives every item the group’s name', () => {
    render(<RadioGroup name="plan">{items}</RadioGroup>)
    for (const radio of screen.getAllByRole('radio')) expect(radio).toHaveAttribute('name', 'plan')
  })

  it('starts on its defaultValue and moves with the choice', async () => {
    const onValueChange = vi.fn()
    render(
      <RadioGroup name="plan" defaultValue="a" onValueChange={onValueChange}>
        {items}
      </RadioGroup>,
    )
    expect(screen.getByRole('radio', { name: 'Alpha' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Beta' }))
    expect(screen.getByRole('radio', { name: 'Beta' })).toBeChecked()
    expect(onValueChange).toHaveBeenCalledWith('b')
  })

  it('shows its value when controlled, and only reports a choice', async () => {
    const onValueChange = vi.fn()
    render(
      <RadioGroup name="plan" value="a" onValueChange={onValueChange}>
        {items}
      </RadioGroup>,
    )
    await userEvent.click(screen.getByRole('radio', { name: 'Beta' }))
    expect(onValueChange).toHaveBeenCalledWith('b')
    expect(screen.getByRole('radio', { name: 'Alpha' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Beta' })).not.toBeChecked()
  })

  it('works without an onValueChange', async () => {
    render(<RadioGroup name="plan">{items}</RadioGroup>)
    await userEvent.click(screen.getByRole('radio', { name: 'Alpha' }))
    expect(screen.getByRole('radio', { name: 'Alpha' })).toBeChecked()
  })

  it('disables every item when the group is disabled', () => {
    render(
      <RadioGroup name="plan" disabled>
        {items}
      </RadioGroup>,
    )
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-disabled', 'true')
    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled()
  })

  it('can disable one item, and give it a class and a ref', () => {
    const ref = createRef<HTMLInputElement>()
    render(
      <RadioGroup name="plan">
        <RadioGroupItem value="a" aria-label="Alpha" disabled className="mine" ref={ref} />
        <RadioGroupItem value="b" aria-label="Beta" />
      </RadioGroup>,
    )
    expect(screen.getByRole('radio', { name: 'Alpha' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: 'Alpha' })).toHaveClass('mine')
    expect(screen.getByRole('radio', { name: 'Beta' })).toBeEnabled()
    expect(ref.current).toBe(screen.getByRole('radio', { name: 'Alpha' }))
  })

  it('hands its element to a ref', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <RadioGroup name="plan" ref={ref}>
        {items}
      </RadioGroup>,
    )
    expect(ref.current).toBe(screen.getByRole('radiogroup'))
  })

  it('refuses an item outside a group', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<RadioGroupItem value="a" />)).toThrow(
      'RadioGroupItem must be rendered inside RadioGroup',
    )
  })
})
