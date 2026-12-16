import { render, screen, within } from '@testing-library/react'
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

  describe('label', () => {
    it('has no label unless one is asked for: the strip is just the pills', () => {
      const { container } = render(<SourceStrip sources={many(2)} onCite={() => {}} />)
      expect(screen.queryByRole('group')).not.toBeInTheDocument()
      expect(screen.queryByText('Citations:')).not.toBeInTheDocument()
      expect(container.querySelector('svg')).not.toBeInTheDocument()
      // One row, as before a label existed: the pills are its children.
      const row = container.firstElementChild!
      expect(row).toHaveClass('mt-3', 'flex', 'flex-wrap')
      expect(within(row as HTMLElement).getAllByRole('button')).toHaveLength(2)
    })

    it('says "Citations:" and names the group it heads, for an empty label, with no icon', () => {
      render(<SourceStrip sources={many(2)} onCite={() => {}} label={{}} />)
      const group = screen.getByRole('group', { name: 'Citations:' })
      expect(within(group).getAllByRole('button')).toHaveLength(2)
      expect(group.querySelector('svg')).not.toBeInTheDocument()
    })

    it('adds the library’s document icon for icon: true, hidden from a screen reader', () => {
      render(<SourceStrip sources={many(1)} onCite={() => {}} label={{ icon: true }} />)
      const group = screen.getByRole('group', { name: 'Citations:' })
      const icon = group.querySelector('svg')!
      expect(icon).toBeInTheDocument()
      expect(icon.closest('[aria-hidden="true"]')).not.toBeNull()
    })

    it('shows the text it is given, exactly, with the icon it is given', () => {
      render(
        <SourceStrip
          sources={many(1)}
          onCite={() => {}}
          label={{ text: 'Sources', icon: <svg data-testid="mine" /> }}
        />,
      )
      expect(screen.getByRole('group', { name: 'Sources' })).toBeInTheDocument()
      expect(screen.queryByText('Citations:')).not.toBeInTheDocument()
      // Decorative: the icon is hidden from a screen reader.
      expect(screen.getByTestId('mine').closest('[aria-hidden="true"]')).not.toBeNull()
    })

    it('keeps the default text when only another field is set', () => {
      render(<SourceStrip sources={many(1)} onCite={() => {}} label={{ bold: true }} />)
      expect(screen.getByRole('group', { name: 'Citations:' })).toBeInTheDocument()
    })

    it('takes a node as the text, not only a string', () => {
      render(
        <SourceStrip
          sources={many(1)}
          onCite={() => {}}
          label={{
            text: (
              <>
                Citations <b>(1)</b>
              </>
            ),
          }}
        />,
      )
      expect(screen.getByRole('group', { name: 'Citations (1)' })).toBeInTheDocument()
    })

    it.each([
      ['null', null],
      ['false', false],
    ] as const)('draws no icon when the icon is %s', (_name, icon) => {
      render(<SourceStrip sources={many(1)} onCite={() => {}} label={{ icon }} />)
      const group = screen.getByRole('group', { name: 'Citations:' })
      expect(group.querySelector('svg')).not.toBeInTheDocument()
    })

    it.each([
      ['label is null', null],
      ['label is false', false],
      ['text is null', { text: null }],
      ['text is false', { text: false }],
      ['text is empty', { text: '' }],
    ] as const)('renders no label row at all when the %s', (_name, label) => {
      // An icon with no text beside it would mean nothing, so it goes too.
      const { container } = render(
        <SourceStrip
          sources={many(2)}
          onCite={() => {}}
          label={label === null || label === false ? label : { ...label, icon: <svg /> }}
        />,
      )
      expect(screen.queryByRole('group')).not.toBeInTheDocument()
      expect(container.querySelector('svg')).not.toBeInTheDocument()
      expect(screen.queryByText('Citations:')).not.toBeInTheDocument()
      expect(screen.getAllByRole('button')).toHaveLength(2)
    })

    it('is semibold, and bold when asked', () => {
      const { rerender } = render(<SourceStrip sources={many(1)} onCite={() => {}} label={{}} />)
      const label = () => screen.getByText('Citations:').parentElement
      expect(label()).toHaveClass('font-semibold')
      expect(label()).not.toHaveClass('font-bold')
      rerender(<SourceStrip sources={many(1)} onCite={() => {}} label={{ bold: true }} />)
      expect(label()).toHaveClass('font-bold')
      expect(label()).not.toHaveClass('font-semibold')
    })

    it('leaves the pills as they were when the label is bold', () => {
      render(<SourceStrip sources={many(1)} onCite={() => {}} label={{ bold: true }} />)
      expect(screen.getByRole('button', { name: /Doc 1/ })).toHaveClass('font-medium')
    })

    it.each([
      ['sm', 'text-[11px]', '13'],
      ['md', 'text-xs', '14'],
      ['lg', 'text-sm', '16'],
    ] as const)('sets the %s size as %s, with the icon at %spx', (size, text, icon) => {
      render(<SourceStrip sources={many(1)} onCite={() => {}} label={{ size, icon: true }} />)
      const group = screen.getByRole('group', { name: 'Citations:' })
      expect(screen.getByText('Citations:').parentElement).toHaveClass(text)
      expect(group.querySelector('svg')).toHaveAttribute('width', icon)
    })

    it('is the md size unless told otherwise', () => {
      render(<SourceStrip sources={many(1)} onCite={() => {}} label={{}} />)
      expect(screen.getByText('Citations:').parentElement).toHaveClass('text-xs')
    })

    it('leaves the pills at their own size whatever the label size', () => {
      render(<SourceStrip sources={many(1)} onCite={() => {}} label={{ size: 'lg' }} />)
      expect(screen.getByRole('button', { name: /Doc 1/ })).toHaveClass('text-[13px]')
    })

    it('leaves the toggle and the pills as they were beneath it', async () => {
      render(<SourceStrip sources={many(10)} onCite={() => {}} label={{}} />)
      const group = screen.getByRole('group', { name: 'Citations:' })
      await userEvent.click(within(group).getByRole('button', { name: '+2 more' }))
      expect(within(group).getAllByRole('button', { name: /Doc/ })).toHaveLength(10)
    })

    it.each([
      ['sm', 'text-[10px]', '12'],
      ['md', 'text-[11px]', '13'],
      ['lg', 'text-[13px]', '15'],
    ] as const)(
      'steps the %s size down to %s in the compact size, icon %spx',
      (size, text, icon) => {
        render(
          <UiSizeProvider value="compact">
            <SourceStrip sources={many(1)} onCite={() => {}} label={{ size, icon: true }} />
          </UiSizeProvider>,
        )
        const group = screen.getByRole('group', { name: 'Citations:' })
        expect(screen.getByText('Citations:').parentElement).toHaveClass(text)
        expect(group.querySelector('svg')).toHaveAttribute('width', icon)
      },
    )
  })
})
