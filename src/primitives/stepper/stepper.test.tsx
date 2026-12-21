import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Stepper } from './stepper'

const STEPS = ['Upload', 'Review', 'Publish']

describe('Stepper', () => {
  it('lists the steps and marks the current one', () => {
    render(<Stepper steps={STEPS} current={1} />)
    const list = screen.getByRole('list', { name: 'Steps' })
    const items = within(list).getAllByRole('listitem')
    expect(
      items.map((li) => li.textContent?.replace(/^\d/, '').replace(', completed', '')),
    ).toEqual(STEPS)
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

  it('says which steps are finished, and what was chosen in them', () => {
    render(
      <Stepper
        steps={[
          { label: 'Upload', summary: 'Q3 report' },
          { label: 'Review', summary: 'Hidden' },
          'Publish',
        ]}
        current={1}
      />,
    )
    expect(screen.getByText(', completed')).toBeInTheDocument()
    expect(screen.getByText('Q3 report')).toBeInTheDocument()
    // A step that is not finished has nothing to summarise yet.
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument()
  })

  it('lets the host say which steps are finished', () => {
    render(
      <Stepper
        steps={[
          { label: 'Upload', complete: false },
          { label: 'Review', complete: true },
          'Publish',
        ]}
        current={2}
      />,
    )
    const items = screen.getAllByRole('listitem')
    expect(within(items[0]).queryByText(', completed')).not.toBeInTheDocument()
    expect(within(items[1]).getByText(', completed')).toBeInTheDocument()
  })

  it('stays a display until it is given onSelect', () => {
    render(<Stepper steps={STEPS} current={1} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('makes every other step a button when it is given onSelect, finished ones included', () => {
    const onSelect = vi.fn()
    render(<Stepper steps={STEPS} current={1} onSelect={onSelect} />)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Upload, completed',
      '3Publish',
    ])
    fireEvent.click(screen.getByRole('button', { name: /Publish/ }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(2)
  })

  it('only offers the steps canSelect allows', () => {
    render(
      <Stepper steps={STEPS} current={0} onSelect={vi.fn()} canSelect={(index) => index === 1} />,
    )
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Review/ })).toBeInTheDocument()
  })

  describe('as bars in a band', () => {
    const band = [
      { label: 'Source', summary: 'Support articles' },
      { label: 'Connect', summary: 'support.example.com' },
      { label: 'Schedule' },
      { label: 'Review' },
    ]
    const bars = (container: HTMLElement) =>
      [...container.querySelectorAll('li')].map(
        (li) => li.querySelector<HTMLElement>('span[aria-hidden="true"]')?.className ?? '',
      )

    it('lists the steps with the one in view marked, and what was chosen in finished ones', () => {
      render(<Stepper steps={band} current={2} orientation="band" />)
      const items = within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem')
      expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, null, 'step', null])
      expect(screen.getByText('Support articles')).toBeInTheDocument()
      expect(screen.getByText('support.example.com')).toBeInTheDocument()
      expect(screen.getAllByText(', completed')).toHaveLength(2)
    })

    it('draws finished steps green, the one in view white, and the rest dim', () => {
      const { container } = render(<Stepper steps={band} current={2} orientation="band" />)
      const [done, , current, upcoming] = bars(container)
      expect(done).toContain('bg-on-brand-success')
      expect(bars(container)[1]).toContain('bg-on-brand-success')
      expect(current).toContain('bg-white')
      expect(current).not.toContain('bg-white/20')
      expect(upcoming).toContain('bg-white/20')
    })

    it('draws a failed step red, and says so in words for those who cannot see colour', () => {
      const { container } = render(
        <Stepper
          steps={[...band.slice(0, 3), { label: 'Review', error: true }]}
          current={3}
          orientation="band"
        />,
      )
      expect(bars(container)[3]).toContain('bg-on-brand-danger')
      expect(bars(container)[3]).not.toContain('bg-white')
      // Once for the screen reader after the name, once drawn under it.
      expect(screen.getAllByText(/Needs attention/)).toHaveLength(2)
    })

    it('takes its own words for a failed step', () => {
      render(
        <Stepper
          steps={[{ label: 'Review', error: true }]}
          current={0}
          orientation="band"
          errorLabel="Not saved"
        />,
      )
      expect(screen.getAllByText(/Not saved/)).toHaveLength(2)
    })

    it('makes steps buttons when given onSelect, with the bar and the name in one target', () => {
      const onSelect = vi.fn()
      render(<Stepper steps={band} current={2} orientation="band" onSelect={onSelect} />)
      expect(screen.getAllByRole('button')).toHaveLength(3)
      fireEvent.click(screen.getByRole('button', { name: /Source/ }))
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(0)
    })

    it('says which step this is in one line for a narrow screen', () => {
      const { container } = render(<Stepper steps={band} current={1} orientation="band" />)
      const line = container.querySelector('p.sm\\:hidden')
      expect(line).toHaveTextContent('Step 2 of 4 · Connect')
      expect(line).toHaveAttribute('aria-hidden', 'true')
    })
  })

  it('marks a failed step red in the strip and the rail too', () => {
    render(<Stepper steps={['Upload', { label: 'Review', error: true }]} current={1} />)
    expect(screen.getByText('Review').className).toContain('text-danger-fg')
    expect(screen.getAllByText(/Needs attention/)).toHaveLength(2)
  })
})
