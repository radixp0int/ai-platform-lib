import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AskedOverChip, AskedOverScope } from '../../engine/types'
import { AskedOverStrip } from './asked-over-strip'

const chips: AskedOverChip[] = [
  { kind: 'scope', label: 'All sources' },
  { kind: 'facet', prefix: 'Team', label: 'Finance', count: 12 },
  { kind: 'query', prefix: 'Order number contains', label: '1042' },
  { kind: 'custom', prefix: 'Period', label: 'Q3' },
]
const scope = (extra: Partial<AskedOverScope> = {}): AskedOverScope => ({
  total: 412,
  chips,
  capturedAt: '2026-03-01T00:00:00Z',
  ...extra,
})
const collapsed = () => screen.getByRole('button', { name: /Filters used/ })

describe('AskedOverStrip collapsed', () => {
  it('draws nothing for a question asked over nothing', () => {
    const { container } = render(<AskedOverStrip scope={scope({ chips: [] })} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('says how many it was asked over, with the first two labels and a count of the rest', () => {
    render(<AskedOverStrip scope={scope()} />)
    expect(collapsed()).toHaveAccessibleName('Filters used: 412 items')
    expect(collapsed()).toHaveTextContent('All sources · Team: Finance')
    expect(collapsed()).toHaveTextContent('+2')
  })

  it('shows only one label in the compact density', () => {
    render(<AskedOverStrip scope={scope()} density="compact" />)
    expect(collapsed()).toHaveTextContent('All sources')
    expect(collapsed()).not.toHaveTextContent('Team: Finance')
    expect(collapsed()).toHaveTextContent('+3')
  })

  it('says “item” for one, and counts in the unit it is given', () => {
    const { rerender } = render(<AskedOverStrip scope={scope({ total: 1 })} />)
    expect(collapsed()).toHaveAccessibleName('Filters used: 1 item')
    rerender(<AskedOverStrip scope={scope()} unit="documents" />)
    expect(collapsed()).toHaveAccessibleName('Filters used: 412 documents')
    rerender(<AskedOverStrip scope={scope({ total: 1 })} unit="documents" />)
    expect(collapsed()).toHaveAccessibleName('Filters used: 1 document')
  })

  it('writes a thousand with a separator', () => {
    render(<AskedOverStrip scope={scope({ total: 20412 })} />)
    expect(collapsed()).toHaveAccessibleName('Filters used: 20,412 items')
  })

  it('leaves out the “+N” when every label fits, and the labels when there is no room for any', () => {
    render(<AskedOverStrip scope={scope({ chips: chips.slice(0, 2) })} />)
    expect(collapsed()).not.toHaveTextContent('+')
  })

  it('says nothing about a change when it is not told the current filters', () => {
    render(<AskedOverStrip scope={scope()} />)
    expect(collapsed().getAttribute('aria-label')).not.toContain('changed')
  })

  it('says so when the filters have changed since', () => {
    render(<AskedOverStrip scope={scope()} current={[]} />)
    expect(collapsed()).toHaveAccessibleName('Filters used: 412 items, changed since')
    expect(collapsed()).toHaveClass('bg-caution-surface')
  })

  it('says nothing when the filters are the same, however their counts moved', () => {
    render(<AskedOverStrip scope={scope()} current={chips.map((c) => ({ ...c, count: 99 }))} />)
    expect(collapsed().getAttribute('aria-label')).not.toContain('changed')
  })

  it('takes a class', () => {
    render(<AskedOverStrip scope={scope()} className="mine" />)
    expect(collapsed()).toHaveClass('mine')
  })
})

describe('AskedOverStrip open', () => {
  const open = async (ui: React.ReactElement) => {
    render(ui)
    await userEvent.click(collapsed())
  }

  it('opens to every filter as a chip, and closes again', async () => {
    await open(<AskedOverStrip scope={scope()} />)
    expect(screen.getByText(/Searched over/)).toHaveTextContent('Searched over 412 items')
    expect(screen.getByText('Finance')).toBeInTheDocument()
    expect(screen.getByText('Team:')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Hide the filters used' }))
    expect(collapsed()).toBeInTheDocument()
  })

  it('draws a scope chip without its prefix, and a query chip with its phrase', async () => {
    await open(
      <AskedOverStrip
        scope={scope({
          chips: [
            { kind: 'scope', prefix: 'Ignored', label: 'All sources' },
            { kind: 'query', prefix: 'Name contains', label: 'acme' },
          ],
        })}
      />,
    )
    expect(screen.queryByText('Ignored:')).not.toBeInTheDocument()
    expect(screen.getByText('Name contains')).toBeInTheDocument()
  })

  it('says the filters are the ones currently set when nothing changed', async () => {
    await open(<AskedOverStrip scope={scope()} current={chips} />)
    expect(screen.getByText('These are the filters currently set.')).toBeInTheDocument()
    expect(screen.queryByText('changed since')).not.toBeInTheDocument()
  })

  it('says it has changed since, and offers to put the recorded filters back', async () => {
    const onRestore = vi.fn()
    await open(<AskedOverStrip scope={scope()} current={[]} onRestore={onRestore} />)
    expect(screen.getByText('changed since')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Use these filters again' }))
    expect(onRestore).toHaveBeenCalledTimes(1)
  })

  it('offers no way back when the host gave none', async () => {
    await open(<AskedOverStrip scope={scope()} current={[]} />)
    expect(screen.getByText('changed since')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Use these filters again' }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('These are the filters currently set.')).toBeInTheDocument()
  })
})
