import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import type { Source } from '../../engine/types'
import { SourceStrip } from './source-strip'

const source = (id: number, extra: Partial<Source> = {}): Source => ({
  id,
  title: `Doc ${id}`,
  markdown: '',
  ...extra,
})
const many = (n: number) => Array.from({ length: n }, (_, i) => source(i + 1))

describe('SourceStrip', () => {
  it('shows a numbered pill for each source, and opens it by number', async () => {
    const onCite = vi.fn()
    render(<SourceStrip sources={many(3)} onCite={onCite} />)
    await userEvent.click(screen.getByRole('button', { name: /Doc 2/ }))
    expect(onCite).toHaveBeenCalledWith(2)
    expect(screen.getAllByRole('button')).toHaveLength(3)
  })

  it('offers the original document beside a source that has one, and only then', () => {
    render(
      <SourceStrip
        sources={[source(1, { url: 'https://example.com/a.pdf' }), source(2)]}
        onCite={() => {}}
      />,
    )
    const link = screen.getByRole('link', { name: 'Open original document: Doc 1' })
    expect(link).toHaveAttribute('href', 'https://example.com/a.pdf')
    expect(link).toHaveAttribute('target', '_blank')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('shows eight and folds the rest behind a toggle, when two or more are over', async () => {
    render(<SourceStrip sources={many(10)} onCite={() => {}} />)
    expect(screen.getAllByRole('button', { name: /Doc/ })).toHaveLength(8)
    await userEvent.click(screen.getByRole('button', { name: '+2 more' }))
    expect(screen.getAllByRole('button', { name: /Doc/ })).toHaveLength(10)
    await userEvent.click(screen.getByRole('button', { name: 'Show fewer' }))
    expect(screen.getAllByRole('button', { name: /Doc/ })).toHaveLength(8)
  })

  it('does not fold a single source over the limit', () => {
    render(<SourceStrip sources={many(9)} onCite={() => {}} />)
    expect(screen.getAllByRole('button', { name: /Doc/ })).toHaveLength(9)
    expect(screen.queryByRole('button', { name: /more/ })).not.toBeInTheDocument()
  })

  it('tightens in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <SourceStrip sources={many(1)} onCite={() => {}} />
      </UiSizeProvider>,
    )
    expect(screen.getByRole('button', { name: /Doc 1/ })).toHaveClass('text-xs')
  })

  it('tightens its toggle in the compact size too', () => {
    render(
      <UiSizeProvider value="compact">
        <SourceStrip sources={many(12)} onCite={() => {}} />
      </UiSizeProvider>,
    )
    expect(screen.getByRole('button', { name: '+4 more' })).toHaveClass('text-xs')
  })
})
