import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CodeEditor } from './code-editor'
import type { CodeDiagnostic } from './types'

// Counts the lines the highlight layer draws. Every drawn line splits its
// tokens at the find matches once, so this is how many lines rendered.
const splitCalls = vi.hoisted(() => ({ count: 0 }))
vi.mock('./find-replace/find-replace-model', async (importOriginal) => {
  const original = await importOriginal<typeof import('./find-replace/find-replace-model')>()
  return {
    ...original,
    splitSearchParts: ((...args: Parameters<typeof original.splitSearchParts>) => {
      splitCalls.count++
      return original.splitSearchParts(...args)
    }) as typeof original.splitSearchParts,
  }
})

// How often the view was asked to scroll to the current match.
const reveal = vi.hoisted(() => vi.fn())
vi.mock('./find-replace/reveal-match', () => ({ revealMatch: reveal }))

beforeEach(() => {
  Object.defineProperty(document, 'execCommand', { configurable: true, value: vi.fn(() => true) })
  splitCalls.count = 0
  reveal.mockClear()
})
afterEach(() => {
  Reflect.deleteProperty(document, 'execCommand')
})

const lines = (n: number) => Array.from({ length: n }, (_, i) => `"key${i}": ${i},`).join('\n')

describe('several editors on one page', () => {
  it('gives each field its own id and description', () => {
    render(
      <>
        <CodeEditor label="First" language="json" defaultValue="{}" />
        <CodeEditor label="Second" language="json" defaultValue="{}" />
        <CodeEditor label="Third" language="json" defaultValue="{}" />
      </>,
    )
    const fields = ['First', 'Second', 'Third'].map((name) => screen.getByRole('textbox', { name }))
    expect(new Set(fields.map((field) => field.id)).size).toBe(3)
    for (const field of fields) {
      const help = field.getAttribute('aria-describedby')!
      expect(document.querySelectorAll(`[id="${help}"]`)).toHaveLength(1)
    }
  })

  it('opens Find in the editor that has focus, and only there', async () => {
    const user = userEvent.setup()
    render(
      <>
        <CodeEditor label="First" defaultValue="alpha" />
        <CodeEditor label="Second" defaultValue="alpha" />
      </>,
    )
    await user.click(screen.getByRole('textbox', { name: 'Second' }))
    await user.keyboard('{Control>}f{/Control}')
    expect(screen.getAllByRole('searchbox')).toHaveLength(1)
    await user.keyboard('alpha')
    // The highlight layer is the textarea's sibling: the match is drawn in the
    // second editor and nowhere else.
    const layerOf = (name: string) => screen.getByRole('textbox', { name }).parentElement!
    expect(layerOf('Second').querySelectorAll('mark')).toHaveLength(1)
    expect(layerOf('First').querySelectorAll('mark')).toHaveLength(0)
  })

  it('keeps one options menu open at a time', async () => {
    const user = userEvent.setup()
    render(
      <>
        <CodeEditor label="First" defaultValue="a" />
        <CodeEditor label="Second" defaultValue="b" />
      </>,
    )
    const [first, second] = screen.getAllByRole('button', { name: 'Editor options' })
    await user.click(first)
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    await user.click(second)
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveAttribute('aria-expanded', 'true')
  })

  describe('reporting problems to a host that keeps them', () => {
    // The shape a form takes: one state object, each editor writing its own
    // key from an inline handler, so the handler is new on every render.
    function Form({
      onReport,
    }: {
      onReport: (name: string, problem: CodeDiagnostic | null) => void
    }) {
      const [problems, setProblems] = useState<Record<string, CodeDiagnostic | null>>({})
      const reports = useRef(0)
      const report = (name: string) => (problem: CodeDiagnostic | null) => {
        // React only warns about an update loop in an effect and then keeps
        // going, so a regression here would hang the run rather than fail it.
        if (++reports.current > 20) throw new Error('reported in a loop')
        onReport(name, problem)
        setProblems((all) => ({ ...all, [name]: problem }))
      }
      return (
        <>
          <CodeEditor
            label="One"
            language="json"
            defaultValue="{"
            onDiagnosticChange={report('one')}
          />
          <CodeEditor
            label="Two"
            language="json"
            defaultValue="{}"
            onDiagnosticChange={report('two')}
          />
          <output>{Object.values(problems).filter(Boolean).length} problems</output>
        </>
      )
    }

    it('says so once per change, not once per render', () => {
      const onReport = vi.fn()
      render(<Form onReport={onReport} />)
      expect(screen.getByText('1 problems')).toBeInTheDocument()
      expect(onReport.mock.calls.filter(([name]) => name === 'one')).toHaveLength(1)
      expect(onReport.mock.calls.filter(([name]) => name === 'two')).toHaveLength(1)
    })

    it('says so again when the problem moves, and when it goes', async () => {
      const onReport = vi.fn()
      render(<Form onReport={onReport} />)
      const one = screen.getByRole('textbox', { name: 'One' })
      fireEvent.change(one, { target: { value: '{}' } })
      expect(screen.getByText('0 problems')).toBeInTheDocument()
      const last = onReport.mock.calls.filter(([name]) => name === 'one').at(-1)
      expect(last?.[1]).toBeNull()
    })
  })

  describe('when only the caret moves', () => {
    it('redraws the line it left and the line it reached, not every line', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" language="json" defaultValue={lines(60)} />)
      const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Config' })
      await user.click(field)
      splitCalls.count = 0
      act(() => {
        field.setSelectionRange(40, 40)
        fireEvent.select(field)
      })
      expect(splitCalls.count).toBeLessThanOrEqual(3)
    })

    it('redraws only the edited line when a character is typed', async () => {
      render(<CodeEditor label="Config" language="json" defaultValue={lines(60)} />)
      const field = screen.getByRole('textbox', { name: 'Config' })
      splitCalls.count = 0
      fireEvent.change(field, { target: { value: lines(60).replace('"key3"', '"key3x"') } })
      expect(splitCalls.count).toBeLessThanOrEqual(3)
    })
  })

  describe('scrolling to a find match', () => {
    const text = 'one two\nthree two\nfour'

    it('scrolls inside the editor when the query, Next or Previous moves to a match', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue={text} />)
      await user.click(screen.getByRole('textbox', { name: 'Config' }))
      await user.keyboard('{Control>}f{/Control}')
      reveal.mockClear()
      await user.keyboard('two')
      expect(reveal).toHaveBeenCalledTimes(3)
      // It is handed the editor's own box, so nothing outside it can move.
      const box = reveal.mock.calls.at(-1)?.[0] as HTMLElement
      expect(box).toContainElement(screen.getByRole('textbox', { name: 'Config' }))
      reveal.mockClear()
      await user.click(screen.getByRole('button', { name: 'Next match' }))
      await user.click(screen.getByRole('button', { name: 'Previous match' }))
      expect(reveal).toHaveBeenCalledTimes(2)
    })

    it('does not scroll while typing in the text leaves the current match as it was', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue={text} />)
      const field = screen.getByRole('textbox', { name: 'Config' })
      await user.click(field)
      await user.keyboard('{Control>}f{/Control}')
      await user.keyboard('two')
      reveal.mockClear()
      // Edits after the last match change the text, and the list of matches
      // with it, but not where the person is looking.
      fireEvent.change(field, { target: { value: `${text}!` } })
      fireEvent.change(field, { target: { value: `${text}!!` } })
      expect(reveal).not.toHaveBeenCalled()
    })

    it('scrolls to the match that takes the place of a replaced one', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue={text} />)
      await user.click(screen.getByRole('textbox', { name: 'Config' }))
      await user.keyboard('{Control>}f{/Control}')
      await user.keyboard('two')
      await user.click(screen.getByRole('button', { name: 'Replace' }))
      await user.type(screen.getByRole('textbox', { name: 'Replace with' }), '2')
      reveal.mockClear()
      // The match that was replaced is gone; the next one has moved into its place.
      await user.click(screen.getAllByRole('button', { name: 'Replace' }).at(-1)!)
      expect(screen.getByRole('textbox', { name: 'Config' })).toHaveValue('one 2\nthree two\nfour')
      expect(reveal).toHaveBeenCalledTimes(1)
    })
  })
})
