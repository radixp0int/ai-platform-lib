import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DiffViewer } from './diff-viewer'
import type { DiffViewerProps } from './types'

// jsdom has no `scrollTo` on elements; "next change" scrolls to the change.
let scrollTo: ReturnType<typeof vi.fn>
beforeEach(() => {
  scrollTo = vi.fn()
  Element.prototype.scrollTo = scrollTo as unknown as typeof Element.prototype.scrollTo
})
afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'scrollTo')
})

const lines = (n: number, from = 1) => Array.from({ length: n }, (_, i) => `line ${from + i}`)
const text = (rows: string[]) => rows.join('\n')

const THREE_A = 'a\nb\nc'
const THREE_B = 'a\nB\nc'

// Twenty lines with the tenth changed: a long unchanged run on either side.
const LONG_A = text(lines(20))
const LONG_B = text(lines(20).map((l) => (l === 'line 10' ? 'line ten' : l)))

function setup(props: Partial<DiffViewerProps> = {}) {
  const user = userEvent.setup()
  const view = render(<DiffViewer original={THREE_A} modified={THREE_B} {...props} />)
  return { user, ...view }
}

const menuToggle = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(screen.getByRole('button', { name: 'Editor options' }))
  await user.click(screen.getByRole('switch', { name }))
}

describe('DiffViewer', () => {
  describe('reading a diff', () => {
    it('counts what was added and removed, and says how many lines each side has', () => {
      render(<DiffViewer original={'a\nb\nc'} modified={'a\nB\nc\nd'} />)
      expect(screen.getByText(/\+2/)).toHaveTextContent('Added +2')
      expect(screen.getByText(/−1/)).toHaveTextContent('Removed −1')
      expect(screen.getByText('3 lines')).toBeInTheDocument()
      expect(screen.getByText('4 lines')).toBeInTheDocument()
    })

    it('shows the title and the side labels it was given', () => {
      render(
        <DiffViewer
          original="a"
          modified="b"
          title="prompt.yaml"
          originalLabel="Published"
          modifiedLabel="Draft"
        />,
      )
      expect(screen.getByText('prompt.yaml')).toBeInTheDocument()
      expect(screen.getByText('Published')).toBeInTheDocument()
      expect(screen.getByText('Draft')).toBeInTheDocument()
    })

    it('says there are no changes for two equal texts, and disables the arrows', () => {
      render(<DiffViewer original="same" modified="same" />)
      expect(screen.getByText('No changes')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Previous change' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Next change' })).toBeDisabled()
    })

    it('draws both sides in split view and a +/− column for the changed lines', () => {
      render(<DiffViewer original={'a\nb'} modified={'a\nB'} />)
      expect(screen.getAllByText('−').length).toBeGreaterThan(0)
      expect(screen.getAllByText('+').length).toBeGreaterThan(0)
    })

    it('replaces the default words with the labels it is given', () => {
      render(
        <DiffViewer
          original="a"
          modified="b"
          labels={{ nextChange: 'Suivant', changes: (c, t) => `${c + 1}/${t}` }}
        />,
      )
      expect(screen.getByRole('button', { name: 'Suivant' })).toBeInTheDocument()
      expect(screen.getByText('1/1')).toBeInTheDocument()
    })

    it('hides every control with hideControls', () => {
      render(<DiffViewer original="a" modified="b" hideControls />)
      expect(screen.queryByRole('button', { name: 'Next change' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Editor options' })).not.toBeInTheDocument()
      expect(screen.queryByRole('group', { name: 'Layout' })).not.toBeInTheDocument()
    })

    it('is marked and its controls are off when disabled', () => {
      const { container } = render(
        <DiffViewer original="a" modified="b" disabled onCopyOriginal={() => {}} />,
      )
      expect(container.firstChild).toHaveAttribute('aria-disabled', 'true')
      expect(screen.getByRole('button', { name: 'Editor options' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Find in diff' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'split' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Copy Original' })).toBeDisabled()
    })

    it('takes a class on the outer box', () => {
      const { container } = render(<DiffViewer original="a" modified="b" className="h-96" />)
      expect(container.firstChild).toHaveClass('h-96')
    })
  })

  describe('layout', () => {
    it('switches between split and unified and reports it', async () => {
      const onViewChange = vi.fn()
      const { user } = setup({ onViewChange })
      expect(screen.getByRole('button', { name: 'split' })).toHaveAttribute('aria-pressed', 'true')
      await user.click(screen.getByRole('button', { name: 'unified' }))
      expect(onViewChange).toHaveBeenCalledExactlyOnceWith('unified')
      expect(screen.getByRole('button', { name: 'unified' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(screen.getByText(/− Original · 3 lines/)).toBeInTheDocument()
      expect(screen.getByText(/\+ Modified · 3 lines/)).toBeInTheDocument()
    })

    it('starts where defaultView says', () => {
      render(<DiffViewer original="a" modified="b" defaultView="unified" />)
      expect(screen.getByRole('button', { name: 'unified' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    })

    it('is controlled by `view`, which only the parent changes', async () => {
      const onViewChange = vi.fn()
      const user = userEvent.setup()
      render(<DiffViewer original="a" modified="b" view="split" onViewChange={onViewChange} />)
      await user.click(screen.getByRole('button', { name: 'unified' }))
      expect(onViewChange).toHaveBeenCalledWith('unified')
      expect(screen.getByRole('button', { name: 'split' })).toHaveAttribute('aria-pressed', 'true')
    })

    it('shows one status bar line per side when unified, with the copy buttons', () => {
      render(
        <DiffViewer
          original="a"
          modified="b"
          view="unified"
          onCopyOriginal={() => {}}
          onCopyModified={() => {}}
        />,
      )
      expect(screen.getByRole('button', { name: 'Copy Original' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Copy Modified' })).toBeInTheDocument()
    })
  })

  describe('unchanged lines', () => {
    it('folds a long unchanged run and says how many lines it hides', () => {
      render(<DiffViewer original={LONG_A} modified={LONG_B} />)
      expect(screen.getByRole('button', { name: 'Show 6 unchanged lines' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Show 7 unchanged lines' })).toBeInTheDocument()
      // The context around the change stays.
      expect(screen.getAllByText('line 7').length).toBeGreaterThan(0)
      expect(screen.queryByText('line 1')).not.toBeInTheDocument()
    })

    it('opens a fold when it is pressed', async () => {
      const user = userEvent.setup()
      render(<DiffViewer original={LONG_A} modified={LONG_B} />)
      await user.click(screen.getByRole('button', { name: 'Show 6 unchanged lines' }))
      expect(screen.queryByRole('button', { name: 'Show 6 unchanged lines' })).toBeNull()
      expect(screen.getAllByText('line 1').length).toBeGreaterThan(0)
      expect(screen.getByRole('button', { name: 'Show 7 unchanged lines' })).toBeInTheDocument()
    })

    it('keeps more context when asked to', () => {
      render(<DiffViewer original={LONG_A} modified={LONG_B} context={5} />)
      expect(screen.getByRole('button', { name: 'Show 4 unchanged lines' })).toBeInTheDocument()
    })

    it('does not fold when defaultHideUnchanged is false', () => {
      render(<DiffViewer original={LONG_A} modified={LONG_B} defaultHideUnchanged={false} />)
      expect(screen.queryByRole('button', { name: /unchanged/ })).not.toBeInTheDocument()
      expect(screen.getAllByText('line 1').length).toBeGreaterThan(0)
    })

    it('has a switch in the options menu that folds and unfolds', async () => {
      const { user } = setup({ original: LONG_A, modified: LONG_B })
      await menuToggle(user, 'Hide unchanged')
      expect(screen.queryByRole('button', { name: /unchanged/ })).not.toBeInTheDocument()
      await user.click(screen.getByRole('switch', { name: 'Hide unchanged' }))
      expect(screen.getByRole('button', { name: 'Show 6 unchanged lines' })).toBeInTheDocument()
    })

    it('uses the unchanged label it is given', () => {
      render(
        <DiffViewer
          original={LONG_A}
          modified={LONG_B}
          labels={{ unchanged: (n) => `${n} hidden` }}
        />,
      )
      expect(screen.getByRole('button', { name: '6 hidden' })).toBeInTheDocument()
    })
  })

  describe('moving between changes', () => {
    const TWO_A = text(lines(30))
    const TWO_B = text(lines(30).map((l) => (l === 'line 5' || l === 'line 25' ? `${l}!` : l)))

    it('steps forward and back, wrapping at either end, and scrolls to the change', async () => {
      const user = userEvent.setup()
      render(<DiffViewer original={TWO_A} modified={TWO_B} />)
      expect(screen.getByText('Change 1 of 2')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Next change' }))
      expect(screen.getByText('Change 2 of 2')).toBeInTheDocument()
      expect(scrollTo).toHaveBeenCalledTimes(1)
      await user.click(screen.getByRole('button', { name: 'Next change' }))
      expect(screen.getByText('Change 1 of 2')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Previous change' }))
      expect(screen.getByText('Change 2 of 2')).toBeInTheDocument()
      expect(scrollTo).toHaveBeenCalledTimes(3)
    })

    it('scrolls without animation for people who ask for less motion', async () => {
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (query) => ({ matches: true, media: query }) as MediaQueryList,
      )
      const user = userEvent.setup()
      render(<DiffViewer original={TWO_A} modified={TWO_B} />)
      await user.click(screen.getByRole('button', { name: 'Next change' }))
      expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }))
    })

    it('clamps the position when new props bring fewer changes', async () => {
      const user = userEvent.setup()
      const { rerender } = render(<DiffViewer original={TWO_A} modified={TWO_B} />)
      await user.click(screen.getByRole('button', { name: 'Next change' }))
      rerender(<DiffViewer original={TWO_A} modified={TWO_A.replace('line 5', 'line 5!')} />)
      expect(screen.getByText('Change 1 of 1')).toBeInTheDocument()
    })
  })

  describe('display options', () => {
    it('starts from the options it is given', () => {
      const { container } = render(
        <DiffViewer
          original="a"
          modified="b"
          options={{ wordWrap: 'off', lineNumbers: 'off', statusBar: false }}
        />,
      )
      expect(container.querySelector('.whitespace-pre-wrap')).toBeNull()
      expect(screen.queryByText('Original')).not.toBeInTheDocument()
    })

    it('follows a changed option', () => {
      const { rerender, container } = render(
        <DiffViewer original="a" modified="b" options={{ wordWrap: 'off', statusBar: 'off' }} />,
      )
      expect(container.querySelector('.whitespace-pre-wrap')).toBeNull()
      rerender(
        <DiffViewer
          original="a"
          modified="b"
          options={{ wordWrap: 'on', lineNumbers: 'off', statusBar: 'on' }}
        />,
      )
      expect(container.querySelector('.whitespace-pre-wrap')).not.toBeNull()
      expect(screen.getByText('Original')).toBeInTheDocument()
    })

    it('has switches for word wrap, line numbers and the status bar', async () => {
      const { user, container } = setup()
      expect(container.querySelector('.whitespace-pre-wrap')).not.toBeNull()
      await menuToggle(user, 'Word wrap')
      expect(container.querySelector('.whitespace-pre-wrap')).toBeNull()

      await user.click(screen.getByRole('switch', { name: 'Status bar' }))
      expect(screen.queryByText('Original')).not.toBeInTheDocument()

      const numbered = () => container.querySelectorAll('span.tabular-nums.select-none').length
      expect(numbered()).toBeGreaterThan(0)
      await user.click(screen.getByRole('switch', { name: 'Line numbers' }))
      expect(numbered()).toBe(0)
    })

    it('closes the options menu with Escape and with a click outside', async () => {
      const { user } = setup()
      await user.click(screen.getByRole('button', { name: 'Editor options' }))
      expect(screen.getByRole('dialog', { name: 'Editor options' })).toBeInTheDocument()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Editor options' }))
      await user.click(document.body)
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  describe('formatted view', () => {
    const MIN_A = '{"a":1,"b":[1,2]}'
    const MIN_B = '{"a":2,"b":[1,2]}'

    it('shows the formatted text of both sides and goes back to raw', async () => {
      const user = userEvent.setup()
      render(<DiffViewer original={MIN_A} modified={MIN_B} language="json" />)
      expect(screen.getAllByText('1 lines')).toHaveLength(2)
      const toggle = screen.getByRole('button', { name: 'Format view' })
      expect(toggle).toHaveAttribute('aria-pressed', 'false')
      await user.click(toggle)
      const raw = screen.getByRole('button', { name: 'Raw view' })
      expect(raw).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getAllByText('7 lines')).toHaveLength(2)
      await user.click(raw)
      expect(screen.getByRole('button', { name: 'Format view' })).toBeInTheDocument()
    })

    it('is off when a side is not valid JSON, and when nothing would change', () => {
      const { rerender } = render(<DiffViewer original="{nope" modified={MIN_B} language="json" />)
      expect(screen.getByRole('button', { name: 'Format view' })).toBeDisabled()
      rerender(
        <DiffViewer original={'{\n  "a": 1\n}'} modified={'{\n  "a": 2\n}'} language="json" />,
      )
      expect(screen.getByRole('button', { name: 'Format view' })).toBeDisabled()
    })

    it('is not offered for a language that cannot be formatted', () => {
      render(<DiffViewer original="a" modified="b" language="yaml" />)
      expect(screen.queryByRole('button', { name: 'Format view' })).not.toBeInTheDocument()
    })

    it('takes the language from defaultLanguage until `language` is set', () => {
      render(<DiffViewer original={MIN_A} modified={MIN_B} defaultLanguage="json" />)
      expect(screen.getByRole('button', { name: 'Format view' })).toBeEnabled()
    })
  })

  describe('syntax and word-level colour', () => {
    it('marks the words that changed inside a changed line', () => {
      const { container } = render(
        <DiffViewer original={'color: red'} modified={'color: blue'} language="yaml" />,
      )
      expect(container.querySelectorAll('.rounded-\\[3px\\]').length).toBeGreaterThan(0)
    })

    it('shows every token of a line exactly once', () => {
      render(<DiffViewer original={'{"a": 1}'} modified={'{"a": 2}'} language="json" />)
      expect(screen.getAllByText('"a"')).toHaveLength(2)
    })
  })

  describe('copying a side', () => {
    beforeEach(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
      })
    })
    afterEach(() => {
      Reflect.deleteProperty(navigator, 'clipboard')
    })

    it('copies a side as it is now and tells the caller what was copied', () => {
      const onCopyOriginal = vi.fn()
      const onCopyModified = vi.fn()
      render(
        <DiffViewer
          original="old"
          modified="new"
          originalLabel="Published"
          modifiedLabel="Draft"
          onCopyOriginal={onCopyOriginal}
          onCopyModified={onCopyModified}
        />,
      )
      fireEvent.click(screen.getByRole('button', { name: 'Copy Published' }))
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('old')
      expect(onCopyOriginal).toHaveBeenCalledWith('old')
      fireEvent.click(screen.getByRole('button', { name: 'Copy Draft' }))
      expect(onCopyModified).toHaveBeenCalledWith('new')
      expect(screen.getByRole('button', { name: 'Copied Draft' })).toBeInTheDocument()
    })
  })

  describe('find', () => {
    const findInput = () => screen.getByRole('searchbox', { name: 'Find' })

    it('opens from the button, counts matches on both sides and steps through them', async () => {
      const user = userEvent.setup()
      render(<DiffViewer original={'cat\ndog'} modified={'cat\nCAT'} />)
      await user.click(screen.getByRole('button', { name: 'Find in diff' }))
      await user.type(findInput(), 'cat')
      expect(screen.getByText('1 of 3')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Next match' }))
      expect(screen.getByText('2 of 3')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Previous match' }))
      await user.click(screen.getByRole('button', { name: 'Previous match' }))
      expect(screen.getByText('3 of 3')).toBeInTheDocument()
      await user.type(findInput(), '{Enter}')
      expect(screen.getByText('1 of 3')).toBeInTheDocument()
      await user.type(findInput(), '{Shift>}{Enter}{/Shift}')
      expect(screen.getByText('3 of 3')).toBeInTheDocument()
      expect(document.querySelector('[data-current-search="true"]')).not.toBeNull()
    })

    it('says when nothing matches', async () => {
      const user = userEvent.setup()
      render(<DiffViewer original="a" modified="b" />)
      await user.click(screen.getByRole('button', { name: 'Find in diff' }))
      expect(screen.getByText('0 results')).toBeInTheDocument()
      await user.type(findInput(), 'zzz')
      expect(screen.getByText('No results')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Next match' })).toBeDisabled()
    })

    it('opens with Ctrl+F and closes with Escape', async () => {
      const user = userEvent.setup()
      const { container } = render(<DiffViewer original="a" modified="b" />)
      fireEvent.keyDown(container.firstChild as HTMLElement, { key: 'f', ctrlKey: true })
      expect(findInput()).toBeInTheDocument()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    })

    it('unfolds the whole diff while a query is set', async () => {
      const user = userEvent.setup()
      render(<DiffViewer original={LONG_A} modified={LONG_B} />)
      expect(screen.queryByText('line 1')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Find in diff' }))
      await user.type(findInput(), 'line 1')
      expect(screen.queryByRole('button', { name: /unchanged/ })).not.toBeInTheDocument()
    })

    it('searches the unified view too', async () => {
      const user = userEvent.setup()
      render(<DiffViewer original={'cat'} modified={'cat\ncat'} view="unified" />)
      await user.click(screen.getByRole('button', { name: 'Find in diff' }))
      await user.type(findInput(), 'cat')
      expect(screen.getByText('1 of 3')).toBeInTheDocument()
    })

    it('does not open on a disabled diff', () => {
      const { container } = render(<DiffViewer original="a" modified="b" disabled />)
      fireEvent.keyDown(container.firstChild as HTMLElement, { key: 'f', ctrlKey: true })
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    })
  })
})

/** A parent that owns both texts, as a real one would. */
function Host(props: Partial<DiffViewerProps> & { a?: string; b?: string }) {
  const { a = 'a\nb\nc', b = 'a\nB\nc', onOriginalChange, onModifiedChange, ...rest } = props
  const [original, setOriginal] = useState(a)
  const [modified, setModified] = useState(b)
  return (
    <DiffViewer
      {...rest}
      original={original}
      modified={modified}
      onOriginalChange={(v) => {
        setOriginal(v)
        onOriginalChange?.(v)
      }}
      onModifiedChange={(v) => {
        setModified(v)
        onModifiedChange?.(v)
      }}
    />
  )
}

describe('DiffViewer, editing', () => {
  const box = (name: string) => screen.getByRole<HTMLTextAreaElement>('textbox', { name })

  it('gives a textarea only to a side that is editable and has a handler', () => {
    const { rerender } = render(
      <DiffViewer
        original="a"
        modified="b"
        editable="modified"
        onModifiedChange={() => {}}
        onOriginalChange={() => {}}
      />,
    )
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    expect(box('Modified')).toBeInTheDocument()
    expect(screen.getByText('Read only')).toBeInTheDocument()
    expect(screen.getByText('Editable')).toBeInTheDocument()

    rerender(<DiffViewer original="a" modified="b" editable="both" onModifiedChange={() => {}} />)
    expect(screen.getAllByRole('textbox')).toHaveLength(1)

    rerender(
      <DiffViewer
        original="a"
        modified="b"
        editable="both"
        onOriginalChange={() => {}}
        onModifiedChange={() => {}}
      />,
    )
    expect(screen.getAllByRole('textbox')).toHaveLength(2)

    rerender(<DiffViewer original="a" modified="b" onModifiedChange={() => {}} />)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('fills each textarea with its side, an empty line standing in for each gap', () => {
    render(<Host a={'a\nb\nc'} b={'a\nc'} editable="both" />)
    expect(box('Original').value).toBe('a\nb\nc')
    expect(box('Modified').value).toBe('a\n\nc')
  })

  it('reports typing as the side’s own text, without the gap rows', async () => {
    const onModifiedChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Host a={'a\nb\nc'} b={'a\nc'} editable="modified" onModifiedChange={onModifiedChange} />,
    )
    await user.type(box('Modified'), 'x')
    expect(onModifiedChange).toHaveBeenLastCalledWith('a\ncx')
    // The changed line pairs with the first removed one; the other is a gap.
    expect(box('Modified').value).toBe('a\ncx\n')
  })

  it('edits the original side too', async () => {
    const onOriginalChange = vi.fn()
    const user = userEvent.setup()
    render(<Host editable="original" onOriginalChange={onOriginalChange} />)
    await user.type(box('Original'), '!')
    expect(onOriginalChange).toHaveBeenLastCalledWith('a\nb\nc!')
  })

  it('turns off folding and the hide-unchanged switch while editing', async () => {
    const user = userEvent.setup()
    render(<Host a={LONG_A} b={LONG_B} editable="modified" />)
    expect(screen.queryByRole('button', { name: /unchanged/ })).not.toBeInTheDocument()
    expect(box('Modified').value).toContain('line 1')
    await user.click(screen.getByRole('button', { name: 'Editor options' }))
    expect(screen.getByRole('switch', { name: 'Hide unchanged' })).toBeDisabled()
    expect(screen.getByRole('switch', { name: 'Word wrap' })).toBeDisabled()
  })

  it('indents with Tab by tabSize spaces', async () => {
    const onModifiedChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Host b="hi" a="hi" editable="modified" tabSize={4} onModifiedChange={onModifiedChange} />,
    )
    await user.click(box('Modified'))
    await user.keyboard('{Tab}')
    expect(onModifiedChange).toHaveBeenLastCalledWith('hi    ')
  })

  it('indents and outdents every line of a multi-line selection', () => {
    const onModifiedChange = vi.fn()
    render(
      <Host
        a={'one\ntwo'}
        b={'one\ntwo'}
        editable="modified"
        onModifiedChange={onModifiedChange}
      />,
    )
    const el = box('Modified')
    el.setSelectionRange(0, el.value.length)
    fireEvent.keyDown(el, { key: 'Tab' })
    expect(onModifiedChange).toHaveBeenLastCalledWith('  one\n  two')
    el.setSelectionRange(0, el.value.length)
    fireEvent.keyDown(el, { key: 'Tab', shiftKey: true })
    expect(onModifiedChange).toHaveBeenLastCalledWith('one\ntwo')
  })

  it('does nothing for Shift+Tab on a line with no indent', () => {
    const onModifiedChange = vi.fn()
    render(<Host a="x" b="x" editable="modified" onModifiedChange={onModifiedChange} />)
    fireEvent.keyDown(box('Modified'), { key: 'Tab', shiftKey: true })
    expect(onModifiedChange).not.toHaveBeenCalled()
  })

  it('lets Tab leave the box after Escape', async () => {
    const onModifiedChange = vi.fn()
    const user = userEvent.setup()
    render(
      <>
        <Host a="x" b="x" editable="modified" onModifiedChange={onModifiedChange} />
        <button type="button">after</button>
      </>,
    )
    await user.click(box('Modified'))
    await user.keyboard('{Escape}{Tab}')
    expect(onModifiedChange).not.toHaveBeenCalled()
    // And the box catches Tab again once it has been left and re-entered.
    await user.click(box('Modified'))
    await user.keyboard('{Tab}')
    expect(onModifiedChange).toHaveBeenCalledTimes(1)
  })

  it('starts a new line at the indent of the one before', async () => {
    const onModifiedChange = vi.fn()
    const user = userEvent.setup()
    render(<Host a="  foo" b="  foo" editable="modified" onModifiedChange={onModifiedChange} />)
    await user.click(box('Modified'))
    await user.keyboard('{Enter}')
    expect(onModifiedChange).toHaveBeenLastCalledWith('  foo\n  ')
  })

  it('indents deeper after an opening bracket', async () => {
    const onModifiedChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Host a="{" b="{" language="json" editable="modified" onModifiedChange={onModifiedChange} />,
    )
    await user.click(box('Modified'))
    await user.keyboard('{Enter}')
    expect(onModifiedChange).toHaveBeenLastCalledWith('{\n  ')
  })

  it('joins a line to the real line on the far side of a gap with Backspace and Delete', () => {
    const onModifiedChange = vi.fn()
    render(
      <Host a={'a\nb\nc'} b={'a\nc'} editable="modified" onModifiedChange={onModifiedChange} />,
    )
    const el = box('Modified')
    // "a", a gap, "c": the caret at the start of "c" sits under the gap.
    el.setSelectionRange(3, 3)
    fireEvent.keyDown(el, { key: 'Backspace' })
    expect(onModifiedChange).toHaveBeenLastCalledWith('ac')
  })

  it('does the same with Delete at the end of the line above a gap', () => {
    const onModifiedChange = vi.fn()
    render(
      <Host a={'a\nb\nc'} b={'a\nc'} editable="modified" onModifiedChange={onModifiedChange} />,
    )
    const el = box('Modified')
    el.setSelectionRange(1, 1)
    fireEvent.keyDown(el, { key: 'Delete' })
    expect(onModifiedChange).toHaveBeenLastCalledWith('ac')
  })

  it('leaves Backspace to the browser when the row above is real, or text is selected', () => {
    const onModifiedChange = vi.fn()
    render(<Host a={'a\nb'} b={'a\nb'} editable="modified" onModifiedChange={onModifiedChange} />)
    const el = box('Modified')
    el.setSelectionRange(2, 2)
    fireEvent.keyDown(el, { key: 'Backspace' })
    el.setSelectionRange(0, 3)
    fireEvent.keyDown(el, { key: 'Backspace' })
    expect(onModifiedChange).not.toHaveBeenCalled()
  })

  it('keeps the caret off a gap', () => {
    render(<Host a={'a\nb\nc'} b={'a\nc'} editable="modified" />)
    const el = box('Modified')
    el.focus()
    el.setSelectionRange(2, 2)
    fireEvent.select(el)
    expect(el.selectionStart).toBe(3)
    expect(el.selectionEnd).toBe(3)
  })

  it('undoes and redoes with the keyboard', async () => {
    const user = userEvent.setup()
    render(<Host a="x" b="x" editable="modified" />)
    await user.click(box('Modified'))
    await user.keyboard('abc')
    expect(box('Modified').value).toBe('xabc')
    await user.keyboard('{Control>}z{/Control}')
    expect(box('Modified').value).toBe('x')
    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')
    expect(box('Modified').value).toBe('xabc')
    await user.keyboard('{Meta>}z{/Meta}')
    expect(box('Modified').value).toBe('x')
    await user.keyboard('{Control>}y{/Control}')
    expect(box('Modified').value).toBe('xabc')
  })

  it('does nothing when there is nothing to undo or redo', async () => {
    const onModifiedChange = vi.fn()
    const user = userEvent.setup()
    render(<Host a="x" b="x" editable="modified" onModifiedChange={onModifiedChange} />)
    await user.click(box('Modified'))
    await user.keyboard('{Control>}z{/Control}{Control>}y{/Control}')
    expect(onModifiedChange).not.toHaveBeenCalled()
  })

  it('undoes through the browser’s own Edit menu too', () => {
    render(<Host a="x" b="x" editable="modified" />)
    const el = box('Modified')
    fireEvent.change(el, { target: { value: 'xy' } })
    expect(el.value).toBe('xy')
    const undo = new InputEvent('beforeinput', { inputType: 'historyUndo', cancelable: true })
    act(() => {
      el.dispatchEvent(undo)
    })
    expect(undo.defaultPrevented).toBe(true)
    expect(el.value).toBe('x')
    const redo = new InputEvent('beforeinput', { inputType: 'historyRedo', cancelable: true })
    act(() => {
      el.dispatchEvent(redo)
    })
    expect(el.value).toBe('xy')
    // Any other beforeinput is an edit about to land, and is left alone.
    const typing = new InputEvent('beforeinput', { inputType: 'insertText', cancelable: true })
    el.dispatchEvent(typing)
    expect(typing.defaultPrevented).toBe(false)
  })

  it('describes the editor to a screen reader, and says when it is disabled', () => {
    const { rerender } = render(
      <DiffViewer
        original="a"
        modified="b"
        language="json"
        editable="modified"
        onModifiedChange={() => {}}
      />,
    )
    expect(box('Modified')).toHaveAccessibleDescription(
      'JSON. Tab indents. Press Escape, then Tab, to leave the editor.',
    )
    rerender(
      <DiffViewer
        original="a"
        modified="b"
        language="json"
        editable="modified"
        disabled
        onModifiedChange={() => {}}
      />,
    )
    expect(box('Modified')).toBeDisabled()
    expect(box('Modified')).toHaveAccessibleDescription('JSON, disabled.')
  })

  describe('unified view', () => {
    it('has one textarea, the modified side’s', () => {
      render(<Host editable="both" view="unified" />)
      expect(screen.getAllByRole('textbox')).toHaveLength(1)
      expect(box('Modified')).toBeInTheDocument()
      expect(screen.getByText('Editing Modified')).toBeInTheDocument()
    })

    it('edits the original when only the original is editable', async () => {
      const onOriginalChange = vi.fn()
      const user = userEvent.setup()
      render(<Host editable="original" view="unified" onOriginalChange={onOriginalChange} />)
      expect(screen.getByText('Editing Original')).toBeInTheDocument()
      await user.type(box('Original'), '?')
      expect(onOriginalChange).toHaveBeenLastCalledWith(expect.stringContaining('?'))
    })
  })

  describe('formatting the editable sides', () => {
    it('formats both sides at once', async () => {
      const onOriginalChange = vi.fn()
      const onModifiedChange = vi.fn()
      const user = userEvent.setup()
      render(
        <Host
          a={'{"a":1}'}
          b={'{"a":2}'}
          language="json"
          editable="both"
          onOriginalChange={onOriginalChange}
          onModifiedChange={onModifiedChange}
        />,
      )
      await user.click(screen.getByRole('button', { name: 'Format editable' }))
      expect(onOriginalChange).toHaveBeenCalledWith('{\n  "a": 1\n}')
      expect(onModifiedChange).toHaveBeenCalledWith('{\n  "a": 2\n}')
    })

    it('is off when there is nothing to format', () => {
      render(<Host a={'{\n  "a": 1\n}'} b={'{\n  "a": 2\n}'} language="json" editable="both" />)
      expect(screen.getByRole('button', { name: 'Format editable' })).toBeDisabled()
    })

    it('formats only the side that can be edited', async () => {
      const onOriginalChange = vi.fn()
      const onModifiedChange = vi.fn()
      const user = userEvent.setup()
      render(
        <Host
          a={'{"a":1}'}
          b={'{"a":2}'}
          language="json"
          editable="modified"
          onOriginalChange={onOriginalChange}
          onModifiedChange={onModifiedChange}
        />,
      )
      await user.click(screen.getByRole('button', { name: 'Format editable' }))
      expect(onOriginalChange).not.toHaveBeenCalled()
      expect(onModifiedChange).toHaveBeenCalledTimes(1)
    })
  })

  describe('replace', () => {
    const open = async (user: ReturnType<typeof userEvent.setup>, root: ChildNode | null) => {
      fireEvent.keyDown(root as HTMLElement, { key: 'h', ctrlKey: true })
      await user.type(screen.getByRole('searchbox', { name: 'Find' }), 'cat')
    }

    it('replaces the current match on an editable side', async () => {
      const onModifiedChange = vi.fn()
      const user = userEvent.setup()
      const { container } = render(
        <Host a="dog" b={'cat and cat'} editable="modified" onModifiedChange={onModifiedChange} />,
      )
      await open(user, container.firstChild)
      await user.type(screen.getByRole('textbox', { name: 'Replace with' }), 'bird')
      const replace = screen
        .getAllByRole('button', { name: 'Replace' })
        .find((b) => !b.hasAttribute('aria-expanded'))!
      await user.click(replace)
      expect(onModifiedChange).toHaveBeenLastCalledWith('bird and cat')
    })

    it('replaces every match on every editable side', async () => {
      const onOriginalChange = vi.fn()
      const onModifiedChange = vi.fn()
      const user = userEvent.setup()
      const { container } = render(
        <Host
          a="cat"
          b={'cat and cat'}
          editable="both"
          onOriginalChange={onOriginalChange}
          onModifiedChange={onModifiedChange}
        />,
      )
      await open(user, container.firstChild)
      await user.type(screen.getByRole('textbox', { name: 'Replace with' }), 'bird')
      await user.click(screen.getByRole('button', { name: 'All' }))
      expect(onOriginalChange).toHaveBeenLastCalledWith('bird')
      expect(onModifiedChange).toHaveBeenLastCalledWith('bird and bird')
    })

    it('cannot replace in a side that is read only', async () => {
      const user = userEvent.setup()
      const { container } = render(<Host a="cat" b="dog" editable="modified" />)
      await open(user, container.firstChild)
      const bar = screen.getByRole('searchbox', { name: 'Find' }).parentElement!.parentElement!
      expect(within(bar).getByRole('button', { name: 'All' })).toBeDisabled()
      const replace = within(bar)
        .getAllByRole('button', { name: 'Replace' })
        .find((b) => !b.hasAttribute('aria-expanded'))!
      expect(replace).toBeDisabled()
    })

    it('has no replace field in a read-only diff', async () => {
      const user = userEvent.setup()
      render(<DiffViewer original="cat" modified="cat" />)
      await user.click(screen.getByRole('button', { name: 'Find in diff' }))
      expect(screen.queryByRole('button', { name: 'Replace' })).not.toBeInTheDocument()
    })
  })
})
