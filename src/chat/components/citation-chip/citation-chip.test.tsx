import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import type { CitationPreview } from '../../engine/highlights'
import { CitationChip } from './citation-chip'
import { CitationPreviewCard } from './citation-preview/citation-preview'

const PREVIEW: CitationPreview = {
  sourceId: 2,
  title: 'Renewal policy',
  passages: ['Renewals need two approvals.'],
  more: 0,
}

describe('CitationChip', () => {
  it('is a button named for the reference it opens', async () => {
    const onClick = vi.fn()
    render(<CitationChip n={3} onClick={onClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open reference 3' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('keeps its own tooltip text when it has no preview', () => {
    render(<CitationChip n={3} />)
    expect(screen.getByRole('button')).toHaveAttribute('title', 'Reference 3')
  })

  it('drops the native tooltip when a card will show instead', () => {
    render(<CitationChip n={3} preview={() => PREVIEW} />)
    expect(screen.getByRole('button')).not.toHaveAttribute('title')
  })
})

describe('CitationChip preview', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  const wait = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms)
    })

  it('opens a card of the cited passage when the pointer rests on it', () => {
    const preview = vi.fn(() => PREVIEW)
    render(<CitationChip n={2} preview={preview} />)
    expect(preview).not.toHaveBeenCalled()
    fireEvent.pointerEnter(screen.getByRole('button'), { pointerType: 'mouse' })
    wait(180)
    expect(preview).toHaveBeenCalledWith(2)
    expect(screen.getByText('Renewals need two approvals.')).toBeInTheDocument()
  })

  it('describes the passage to a screen reader from inside the chip', () => {
    render(<CitationChip n={2} preview={() => PREVIEW} />)
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Open reference 2' }), {
      pointerType: 'mouse',
    })
    wait(180)
    expect(screen.getByRole('button', { name: 'Open reference 2' })).toHaveAccessibleDescription(
      'Renewal policy. Renewals need two approvals.',
    )
  })

  it('shows nothing when the lookup finds no source', () => {
    render(<CitationChip n={9} preview={() => null} />)
    fireEvent.pointerEnter(screen.getByRole('button'), { pointerType: 'mouse' })
    wait(180)
    expect(screen.queryByText('Open reference')).not.toBeInTheDocument()
  })

  it('opens the reference from the card as well', () => {
    const onClick = vi.fn()
    render(<CitationChip n={2} onClick={onClick} preview={() => PREVIEW} />)
    fireEvent.pointerEnter(screen.getByRole('button'), { pointerType: 'mouse' })
    wait(180)
    fireEvent.click(screen.getByRole('button', { name: 'Open reference' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('sizes the card down in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <CitationChip n={2} preview={() => PREVIEW} />
      </UiSizeProvider>,
    )
    fireEvent.pointerEnter(screen.getByRole('button'), { pointerType: 'mouse' })
    wait(180)
    expect(screen.getByText('Renewal policy')).toHaveClass('text-xs')
  })
})

describe('CitationPreviewCard', () => {
  it('shows the source number, its title and each cited passage', () => {
    render(
      <CitationPreviewCard
        preview={{ ...PREVIEW, passages: ['One.', 'Two.'] }}
        onOpenReference={() => {}}
      />,
    )
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('Renewal policy')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['One.', 'Two.'])
    expect(screen.getByText('One.').tagName).toBe('MARK')
  })

  it('shows the document’s opening, unmarked, when no passage was cited', () => {
    render(
      <CitationPreviewCard preview={{ ...PREVIEW, passages: [], lead: 'This policy covers…' }} />,
    )
    expect(screen.getByText('This policy covers…').tagName).toBe('P')
    expect(document.querySelector('mark')).toBeNull()
  })

  it('says how many passages were left out, in the singular or the plural', () => {
    const { rerender } = render(<CitationPreviewCard preview={{ ...PREVIEW, more: 1 }} />)
    expect(screen.getByText('+1 more passage')).toBeInTheDocument()
    rerender(<CitationPreviewCard preview={{ ...PREVIEW, more: 4 }} />)
    expect(screen.getByText('+4 more passages')).toBeInTheDocument()
  })

  it('offers the original only when the source has a link', () => {
    const { rerender } = render(<CitationPreviewCard preview={PREVIEW} />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    rerender(<CitationPreviewCard preview={{ ...PREVIEW, url: 'https://example.com/p.pdf' }} />)
    expect(screen.getByRole('link', { name: 'Open original' })).toHaveAttribute(
      'href',
      'https://example.com/p.pdf',
    )
  })

  it('tightens in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <CitationPreviewCard preview={{ ...PREVIEW, more: 2 }} />
      </UiSizeProvider>,
    )
    expect(screen.getByText('+2 more passages')).toHaveClass('text-[10px]')
  })
})
