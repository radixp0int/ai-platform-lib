import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FeatureCatalogue } from '../../../lib/settings/types'
import { FeatureToggles } from './feature-toggles'

type Id = 'reasoning' | 'sources' | 'beta'
const CATALOGUE: FeatureCatalogue<Id> = [
  {
    id: 'before',
    title: 'Before the answer',
    description: 'What happens first.',
    features: [
      { id: 'reasoning', label: 'Show reasoning', hint: 'The model’s working.' },
      { id: 'beta', label: 'Beta tools', locked: true, lockedReason: 'Not on your plan.' },
    ],
  },
  { id: 'after', title: 'After', features: [{ id: 'sources', label: 'Show sources' }] },
  { id: 'empty', title: 'Nothing here', features: [] },
]
const FLAGS = { reasoning: true, sources: false, beta: false }

describe('FeatureToggles', () => {
  it('draws nothing when no section has a feature', () => {
    const { container } = render(
      <FeatureToggles
        catalogue={[{ id: 'a', title: 'A', features: [] }]}
        flags={FLAGS}
        onFlagChange={vi.fn()}
      />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('lists each section with its heading and switches, and leaves out an empty one', () => {
    render(<FeatureToggles catalogue={CATALOGUE} flags={FLAGS} onFlagChange={vi.fn()} />)
    expect(screen.getByText('Before the answer')).toBeInTheDocument()
    expect(screen.getByText('What happens first.')).toBeInTheDocument()
    expect(screen.getByText('After')).toBeInTheDocument()
    expect(screen.queryByText('Nothing here')).toBeNull()
    expect(screen.getAllByRole('switch')).toHaveLength(3)
  })

  it('sets each switch from the flags, and a flag that is missing is off', () => {
    render(
      <FeatureToggles
        catalogue={CATALOGUE}
        flags={{ reasoning: true } as unknown as Record<Id, boolean>}
        onFlagChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('switch', { name: /Show reasoning/ })).toBeChecked()
    expect(screen.getByRole('switch', { name: /Show sources/ })).not.toBeChecked()
  })

  it('reports a switch that is turned, with its id', async () => {
    const onChange = vi.fn()
    render(<FeatureToggles catalogue={CATALOGUE} flags={FLAGS} onFlagChange={onChange} />)
    await userEvent.click(screen.getByRole('switch', { name: /Show sources/ }))
    expect(onChange).toHaveBeenCalledWith('sources', true)
    await userEvent.click(screen.getByRole('switch', { name: /Show reasoning/ }))
    expect(onChange).toHaveBeenCalledWith('reasoning', false)
  })

  it('says what a switch is for, and why a locked one cannot be turned', async () => {
    const onChange = vi.fn()
    render(<FeatureToggles catalogue={CATALOGUE} flags={FLAGS} onFlagChange={onChange} />)
    expect(screen.getByRole('switch', { name: /The model’s working/ })).toBeInTheDocument()
    const locked = screen.getByRole('switch', { name: /Not on your plan/ })
    expect(locked).toBeDisabled()
    await userEvent.click(locked)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not say a reason for a switch that is not locked', () => {
    render(
      <FeatureToggles
        catalogue={[
          {
            id: 'a',
            title: 'A',
            features: [{ id: 'reasoning', label: 'Open one', lockedReason: 'never shown' }],
          },
        ]}
        flags={FLAGS}
        onFlagChange={vi.fn()}
      />,
    )
    expect(screen.queryByText('never shown')).toBeNull()
  })

  it('opens with an intro, when there is one', () => {
    const { rerender } = render(
      <FeatureToggles catalogue={CATALOGUE} flags={FLAGS} onFlagChange={vi.fn()} />,
    )
    expect(screen.queryByText('Applies to every chat.')).toBeNull()
    rerender(
      <FeatureToggles
        catalogue={CATALOGUE}
        flags={FLAGS}
        onFlagChange={vi.fn()}
        intro="Applies to every chat."
      />,
    )
    expect(screen.getByText('Applies to every chat.')).toBeInTheDocument()
  })

  it('can draw a spine with a node a section, and none by default', () => {
    const { container, rerender } = render(
      <FeatureToggles catalogue={CATALOGUE} flags={FLAGS} onFlagChange={vi.fn()} />,
    )
    const nodes = () => container.querySelectorAll('section > span[aria-hidden]')
    expect(nodes()).toHaveLength(0)
    rerender(<FeatureToggles catalogue={CATALOGUE} flags={FLAGS} onFlagChange={vi.fn()} spine />)
    expect(nodes()).toHaveLength(2)
  })
})
