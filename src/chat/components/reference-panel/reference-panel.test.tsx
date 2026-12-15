import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import type { Source } from '../../engine/types'
import { ReferencePanel } from './reference-panel'
import type { ReferenceOriginalProps, ReferencePanelProps } from './types'

// jsdom does not lay out or scroll, and has no top layer for a dialog.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})
beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  Element.prototype.scrollTo = vi.fn() as never
})

const source = (id: number, extra: Partial<Source> = {}): Source => ({
  id,
  title: `Doc ${id}`,
  markdown: `Body of document ${id}.`,
  ...extra,
})
const many = (n: number) => Array.from({ length: n }, (_, i) => source(i + 1))

function setup(props: Partial<ReferencePanelProps> = {}) {
  const onSelect = vi.fn()
  const onClose = vi.fn()
  const sources = props.sources ?? many(3)
  const view = render(
    <ReferencePanel
      sources={sources}
      activeId={2}
      onSelect={onSelect}
      onClose={onClose}
      {...props}
    />,
  )
  return { onSelect, onClose, ...view }
}
const frame = () => screen.getByLabelText(/^Reference \d+:/)

describe('ReferencePanel', () => {
  it('shows the active source, named by its number and title, with its text', () => {
    setup()
    expect(frame()).toHaveAccessibleName('Reference 2: Doc 2')
    expect(screen.getByText('Body of document 2.')).toBeInTheDocument()
    expect(screen.getAllByText('Doc 2').length).toBeGreaterThan(0)
  })

  it('takes focus when it opens, so the arrow keys work at once', () => {
    setup()
    expect(frame()).toHaveFocus()
  })

  it('shows the first source when the one asked for is not there', () => {
    setup({ activeId: 99 })
    expect(frame()).toHaveAccessibleName('Reference 1: Doc 1')
  })

  it('describes the file from only the parts it has', () => {
    const { rerender } = setup({
      sources: [source(1, { fileType: 'PDF', pageCount: 12, updatedLabel: 'Mar 2026' })],
      activeId: 1,
    })
    expect(screen.getByText('PDF · 12 pages · Updated Mar 2026')).toBeInTheDocument()
    rerender(
      <ReferencePanel
        sources={[source(1, { fileType: 'PDF' })]}
        activeId={1}
        onSelect={() => {}}
        onClose={() => {}}
      />,
    )
    expect(screen.getByText('PDF')).toBeInTheDocument()
    rerender(
      <ReferencePanel sources={[source(1)]} activeId={1} onSelect={() => {}} onClose={() => {}} />,
    )
    expect(screen.queryByText(/pages|Updated/)).not.toBeInTheDocument()
  })

  it('links to the original document when the source has one', () => {
    setup({ sources: [source(1, { url: 'https://example.com/a.pdf' })], activeId: 1 })
    expect(screen.getByRole('link', { name: 'Open original document: Doc 1' })).toHaveAttribute(
      'href',
      'https://example.com/a.pdf',
    )
  })

  it('draws smaller in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <ReferencePanel sources={many(2)} activeId={1} onSelect={() => {}} onClose={() => {}} />
      </UiSizeProvider>,
    )
    expect(screen.getAllByText('Doc 1')[0]).toHaveClass('text-ui-small')
  })

  it('scrolls the body to the top when a reference opens with nothing marked', () => {
    setup()
    expect(Element.prototype.scrollTo).toHaveBeenCalled()
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
  })
})

describe('ReferencePanel navigation', () => {
  it('steps to the previous and next reference, and locks the ends', async () => {
    const { onSelect, rerender } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Previous reference' }))
    expect(onSelect).toHaveBeenLastCalledWith(1)
    await userEvent.click(screen.getByRole('button', { name: 'Next reference' }))
    expect(onSelect).toHaveBeenLastCalledWith(3)
    rerender(
      <ReferencePanel sources={many(3)} activeId={1} onSelect={onSelect} onClose={() => {}} />,
    )
    expect(screen.getByRole('button', { name: 'Previous reference' })).toBeDisabled()
    rerender(
      <ReferencePanel sources={many(3)} activeId={3} onSelect={onSelect} onClose={() => {}} />,
    )
    expect(screen.getByRole('button', { name: 'Next reference' })).toBeDisabled()
  })

  it('closes from its button, or comes back from a slide-over with a back button', async () => {
    const { onClose, rerender } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Close references' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    rerender(
      <ReferencePanel
        sources={many(3)}
        activeId={2}
        onSelect={() => {}}
        onClose={onClose}
        backLabel="Back to chat"
      />,
    )
    expect(screen.queryByRole('button', { name: 'Close references' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Back to chat' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('has a rail of numbered pills for several sources, and opens the one pressed', async () => {
    const { onSelect } = setup()
    expect(screen.getByRole('tablist', { name: 'References' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: '3' }))
    expect(onSelect).toHaveBeenCalledWith(3)
  })

  it('has no rail for a single source', () => {
    setup({ sources: [source(1)], activeId: 1 })
    expect(screen.queryByRole('tablist', { name: 'References' })).not.toBeInTheDocument()
  })

  it('moves with the arrow keys, closes on Escape, and ignores other keys', () => {
    const { onSelect, onClose } = setup()
    fireEvent.keyDown(frame(), { key: 'ArrowLeft' })
    expect(onSelect).toHaveBeenLastCalledWith(1)
    fireEvent.keyDown(frame(), { key: 'ArrowRight' })
    expect(onSelect).toHaveBeenLastCalledWith(3)
    fireEvent.keyDown(frame(), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    const other = fireEvent.keyDown(frame(), { key: 'a' })
    expect(other).toBe(true)
    expect(onSelect).toHaveBeenCalledTimes(2)
  })

  it('does not step past either end with the arrow keys', () => {
    const { onSelect, rerender } = setup({ activeId: 1 })
    const left = fireEvent.keyDown(frame(), { key: 'ArrowLeft' })
    expect(left).toBe(true)
    rerender(
      <ReferencePanel sources={many(3)} activeId={3} onSelect={onSelect} onClose={() => {}} />,
    )
    const right = fireEvent.keyDown(frame(), { key: 'ArrowRight' })
    expect(right).toBe(true)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('leaves the arrow keys to the rail when they come from it, so the step is taken once', () => {
    const { onSelect } = setup()
    fireEvent.keyDown(screen.getByRole('tab', { name: '2' }), { key: 'ArrowRight' })
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
})

describe('ReferencePanel jump box', () => {
  const box = () => screen.getByRole('textbox', { name: 'Jump to reference number' })

  it('appears only past twelve sources, showing where it is out of how many', () => {
    const { unmount } = setup({ sources: many(12), activeId: 5 })
    expect(
      screen.queryByRole('textbox', { name: 'Jump to reference number' }),
    ).not.toBeInTheDocument()
    unmount()
    setup({ sources: many(13), activeId: 5 })
    expect(box()).toHaveValue('5')
    expect(screen.getByText('/ 13')).toBeInTheDocument()
  })

  it('takes digits only, and goes to the reference on Enter', async () => {
    const { onSelect } = setup({ sources: many(20), activeId: 1 })
    await userEvent.clear(box())
    await userEvent.type(box(), '1a7{Enter}')
    expect(box()).toHaveValue('17')
    expect(onSelect).toHaveBeenCalledWith(17)
  })

  it('goes on blur too, and goes back to the current one for an unknown number', async () => {
    const { onSelect } = setup({ sources: many(20), activeId: 4 })
    await userEvent.clear(box())
    await userEvent.type(box(), '9')
    await userEvent.tab()
    expect(onSelect).toHaveBeenCalledWith(9)
    await userEvent.clear(box())
    await userEvent.type(box(), '99{Enter}')
    expect(box()).toHaveValue('4')
  })

  it('goes back on Escape, and keeps its keys from the panel’s own', async () => {
    const { onSelect, onClose } = setup({ sources: many(20), activeId: 4 })
    await userEvent.clear(box())
    await userEvent.type(box(), '12{Escape}')
    expect(box()).toHaveValue('4')
    fireEvent.keyDown(box(), { key: 'ArrowRight' })
    expect(onSelect).not.toHaveBeenCalledWith(5)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('selects its number when it takes focus, and follows the reference', async () => {
    const { rerender, onSelect } = setup({ sources: many(20), activeId: 4 })
    await userEvent.click(box())
    expect((box() as HTMLInputElement).selectionEnd).toBe(1)
    rerender(
      <ReferencePanel sources={many(20)} activeId={8} onSelect={onSelect} onClose={() => {}} />,
    )
    expect(box()).toHaveValue('8')
  })
})

describe('ReferencePanel original', () => {
  const drawn = (props: ReferenceOriginalProps) => (
    <div data-testid="file">
      file {props.source.id} at {props.zoom}
    </div>
  )
  const only = (id: number) => (props: ReferenceOriginalProps) =>
    props.source.id === id ? drawn(props) : null

  it('has no switch for a source with no original', () => {
    setup({ renderOriginal: only(1) })
    expect(screen.queryByRole('tab', { name: 'Original' })).not.toBeInTheDocument()
  })

  it('offers Excerpt and Original, starting on the excerpt', async () => {
    setup({ renderOriginal: drawn })
    expect(screen.getByRole('tab', { name: 'Excerpt' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Body of document 2.')).toBeInTheDocument()
    expect(screen.queryByTestId('file')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Original' }))
    expect(screen.getByTestId('file')).toHaveTextContent('file 2 at 1')
    expect(screen.queryByText('Body of document 2.')).not.toBeInTheDocument()
  })

  it('shows the zoom controls on the original, and zooms it once it has opened', async () => {
    let props!: ReferenceOriginalProps
    setup({ renderOriginal: (p) => ((props = p), drawn(p)) })
    await userEvent.click(screen.getByRole('tab', { name: 'Original' }))
    act(() => props.onLoad({ pageCount: 4 }))
    expect(screen.getByText('Page 1 of 4')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByTestId('file')).toHaveTextContent('file 2 at 1.25')
  })

  it('keeps the left and right arrows inside the document, so it scrolls instead of flipping', async () => {
    const { onSelect } = setup({ renderOriginal: drawn })
    await userEvent.click(screen.getByRole('tab', { name: 'Original' }))
    fireEvent.keyDown(screen.getByTestId('file'), { key: 'ArrowRight' })
    fireEvent.keyDown(screen.getByTestId('file'), { key: 'a' })
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('has no pop-out unless asked, and opens the original in a dialog when asked', async () => {
    const { unmount } = setup({ renderOriginal: drawn })
    expect(
      screen.queryByRole('button', { name: 'Open original in a pop-up' }),
    ).not.toBeInTheDocument()
    unmount()
    setup({
      renderOriginal: drawn,
      popOut: true,
      sources: [source(1, { fileType: 'PDF' }), source(2, { fileType: 'PDF' })],
    })
    await userEvent.click(screen.getByRole('button', { name: 'Open original in a pop-up' }))
    const dialog = document.querySelector('dialog')!
    expect(dialog).toHaveAttribute('open')
    expect(dialog.querySelector('[data-testid="file"]')).toBeInTheDocument()
  })

  it('has no pop-out for a source with nothing to pop out', () => {
    setup({ renderOriginal: only(1), popOut: true })
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('goes back to the excerpt when the next source has no original', async () => {
    const { rerender, onSelect } = setup({ renderOriginal: only(2) })
    await userEvent.click(screen.getByRole('tab', { name: 'Original' }))
    rerender(
      <ReferencePanel
        sources={many(3)}
        activeId={1}
        onSelect={onSelect}
        onClose={() => {}}
        renderOriginal={only(2)}
      />,
    )
    expect(screen.getByText('Body of document 1.')).toBeInTheDocument()
  })
})

describe('ReferencePanel sources that were not used', () => {
  // 1 and 2 are cited, 3 and 4 were only read.
  const mixed = [source(1), source(2), source(3, { used: false }), source(4, { used: false })]
  const pills = () => screen.getAllByRole('tab').map((tab) => tab.textContent)

  // The panel is controlled, so the filter needs a host that moves it.
  function Host({ start = 1, sources = mixed }: { start?: number; sources?: Source[] }) {
    const [active, setActive] = useState(start)
    return (
      <>
        <button type="button" onClick={() => setActive(3)}>
          Cite 3
        </button>
        <ReferencePanel
          sources={sources}
          activeId={active}
          onSelect={setActive}
          onClose={() => {}}
          filterMinSources={0}
        />
      </>
    )
  }

  const filterBy = async (name: RegExp) => {
    await userEvent.click(screen.getByRole('button', { name: 'Filter references' }))
    await userEvent.click(screen.getByRole('menuitemradio', { name }))
  }

  it('lists them with the rest, dashed and named as not used', () => {
    setup({ sources: mixed, activeId: 1 })
    expect(pills()).toEqual(['1', '2', '3, not used', '4, not used'])
    expect(screen.getByRole('tab', { name: /^3\b.*not used$/ })).toHaveClass('border-dashed')
    expect(screen.getByRole('tab', { name: '2' })).not.toHaveClass('border-dashed')
    expect(frame()).toHaveAccessibleName('Reference 1: Doc 1')
  })

  it('says so for the one being read', () => {
    setup({ sources: mixed, activeId: 3 })
    expect(frame()).toHaveAccessibleName('Reference 3: Doc 3 (not used)')
  })

  it('has no filter unless there are both kinds', () => {
    const { unmount } = setup({ filterMinSources: 0 })
    expect(screen.queryByRole('button', { name: 'Filter references' })).not.toBeInTheDocument()
    unmount()
    setup({
      sources: [source(1, { used: false }), source(2, { used: false })],
      activeId: 1,
      filterMinSources: 0,
    })
    expect(screen.queryByRole('button', { name: 'Filter references' })).not.toBeInTheDocument()
  })

  it('has no filter unless the host asks for one', () => {
    for (const filterMinSources of [undefined, null]) {
      const { unmount } = setup({ sources: mixed, activeId: 1, filterMinSources })
      expect(screen.queryByRole('button', { name: 'Filter references' })).not.toBeInTheDocument()
      expect(pills()).toHaveLength(4)
      unmount()
    }
  })

  it('hides the filter on a list shorter than the host asks for', () => {
    const view = (filterMinSources: number) => (
      <ReferencePanel
        sources={mixed}
        activeId={1}
        onSelect={() => {}}
        onClose={() => {}}
        filterMinSources={filterMinSources}
      />
    )
    const button = () => screen.queryByRole('button', { name: 'Filter references' })
    const { rerender } = render(view(5))
    expect(button()).not.toBeInTheDocument()
    expect(pills()).toHaveLength(4)
    rerender(view(4))
    expect(button()).toBeInTheDocument()
  })

  it('lists everything again if the button goes while a filter is on', async () => {
    const view = (filterMinSources: number) => (
      <ReferencePanel
        sources={mixed}
        activeId={1}
        onSelect={() => {}}
        onClose={() => {}}
        filterMinSources={filterMinSources}
      />
    )
    const { rerender } = render(view(0))
    await filterBy(/^Used · 2/)
    expect(pills()).toHaveLength(2)
    rerender(view(5))
    expect(pills()).toHaveLength(4)
  })

  it('narrows the list, moves to the first one left, and steps only through those', async () => {
    render(<Host />)
    await filterBy(/^Not used · 2/)
    expect(pills()).toEqual(['3, not used', '4, not used'])
    expect(frame()).toHaveAccessibleName('Reference 3: Doc 3 (not used)')
    expect(screen.getByRole('button', { name: 'Previous reference' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Next reference' }))
    expect(frame()).toHaveAccessibleName('Reference 4: Doc 4 (not used)')
    expect(screen.getByRole('button', { name: 'Next reference' })).toBeDisabled()

    await filterBy(/^Used · 2/)
    expect(pills()).toEqual(['1', '2'])
    expect(frame()).toHaveAccessibleName('Reference 1: Doc 1')
  })

  it('stays on the one being read when the filter keeps it', async () => {
    render(<Host start={2} />)
    await filterBy(/^Used · 2/)
    expect(frame()).toHaveAccessibleName('Reference 2: Doc 2')
  })

  it('ticks the choice in force', async () => {
    render(<Host />)
    await filterBy(/^Used · 2/)
    await userEvent.click(screen.getByRole('button', { name: 'Filter references' }))
    expect(screen.getByRole('menuitemradio', { name: /^Used · 2/ })).toBeChecked()
    expect(screen.getByRole('menuitemradio', { name: /^All · 4/ })).not.toBeChecked()
  })

  it('brings the whole list back when a hidden one is opened from outside', async () => {
    render(<Host />)
    await filterBy(/^Used · 2/)
    await userEvent.click(screen.getByRole('button', { name: 'Cite 3' }))
    expect(pills()).toEqual(['1', '2', '3, not used', '4, not used'])
    // And stays back on the next step, rather than hiding 3 again.
    await userEvent.click(screen.getByRole('button', { name: 'Previous reference' }))
    expect(pills()).toHaveLength(4)
  })

  it('keeps the menu’s keys from the panel behind it', async () => {
    const { onSelect, onClose } = setup({ sources: mixed, activeId: 2, filterMinSources: 0 })
    await userEvent.click(screen.getByRole('button', { name: 'Filter references' }))
    await userEvent.keyboard('{ArrowRight}{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(onSelect).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })
})
