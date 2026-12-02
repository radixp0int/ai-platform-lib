import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Stepper } from './stepper'

const STEPS = ['Upload', 'Review', 'Publish']

describe('Stepper', () => {
  it('lists the steps and marks the current one', () => {
    render(<Stepper steps={STEPS} current={1} />)
    const list = screen.getByRole('list', { name: 'Steps' })
    const items = within(list).getAllByRole('listitem')
    expect(items.map((li) => li.textContent)).toEqual(STEPS)
    expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, 'step', null])
  })

  it('takes another name and a class', () => {
    render(<Stepper steps={STEPS} current={0} label="Setup" className="mine" />)
    expect(screen.getByRole('list', { name: 'Setup' })).toHaveClass('mine')
  })

  it('marks no step when current is outside the list', () => {
    render(<Stepper steps={STEPS} current={-1} />)
    expect(screen.queryByRole('listitem', { current: 'step' })).not.toBeInTheDocument()
  })
})
