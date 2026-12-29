import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CodeEditor } from './code-editor'
import type { CodeDiagnostic, CodeEditorHandle, CodeEditorProps } from './types'

// jsdom has no `execCommand`, which is how the editor inserts text so the
// browser keeps its undo stack. `true` is a browser that took the edit.
let execCommand: ReturnType<typeof vi.fn>
beforeEach(() => {
  execCommand = vi.fn(() => true)
  Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand })
})
afterEach(() => {
  Reflect.deleteProperty(document, 'execCommand')
})

const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Config' })

function Controlled(props: Partial<CodeEditorProps> & { initial?: string }) {
  const { initial = '', onValueChange, ...rest } = props
  const [value, setValue] = useState(initial)
  return (
    <CodeEditor
      label="Config"
      {...rest}
      value={value}
      onValueChange={(v) => {
        setValue(v)
        onValueChange?.(v)
      }}
    />
  )
}

describe('CodeEditor', () => {
  describe('the field', () => {
    it('is a textarea named by its label, holding the text it was given', () => {
      render(<CodeEditor label="Config" defaultValue={'one\ntwo'} />)
      expect(field()).toHaveValue('one\ntwo')
      expect(field()).toHaveAttribute('spellcheck', 'false')
      expect(field()).toHaveAttribute('wrap', 'off')
    })

    it('takes an id, and names a help text for the field to be described by', () => {
      render(<CodeEditor label="Config" id="cfg" language="json" defaultValue="{}" />)
      expect(field()).toHaveAttribute('id', 'cfg')
      expect(field()).toHaveAccessibleDescription(
        'JSON. Tab indents. Press Escape, then Tab, to leave the editor.',
      )
    })

    it('shows the title and the actions in its header', () => {
      render(
        <CodeEditor
          label="Config"
          title="settings.json"
          actions={<button type="button">Save</button>}
        />,
      )
      expect(screen.getByText('settings.json')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
    })

    it('takes a class on the outer box', () => {
      const { container } = render(<CodeEditor label="Config" className="h-80" />)
      expect(container.firstChild).toHaveClass('h-80')
    })

    it('replaces its default words with the labels it is given', () => {
      render(
        <CodeEditor
          label="Config"
          labels={{ noProblems: 'Rien à signaler' }}
          language="json"
          defaultValue="{}"
        />,
      )
      expect(screen.getByText('Rien à signaler')).toBeInTheDocument()
    })
  })

  describe('value', () => {
    it('keeps its own text when uncontrolled, and reports every change', async () => {
      const onChange = vi.fn()
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="a" onValueChange={onChange} />)
      await user.type(field(), 'bc')
      expect(field()).toHaveValue('abc')
      expect(onChange).toHaveBeenLastCalledWith('abc')
    })

    it('shows what the parent passes when controlled', async () => {
      const onChange = vi.fn()
      const user = userEvent.setup()
      render(<CodeEditor label="Config" value="a" onValueChange={onChange} />)
      await user.type(field(), 'b')
      expect(onChange).toHaveBeenCalledWith('ab')
      // The parent did not take it, so the field did not move.
      expect(field()).toHaveValue('a')
    })

    it('is a viewer when controlled with no way to change', () => {
      render(<CodeEditor label="Config" value="a" />)
      expect(field()).toHaveAttribute('readonly')
      expect(field()).toHaveAccessibleDescription('Plain text, read only.')
    })

    it('is read only on request, and can still be selected', () => {
      render(<CodeEditor label="Config" defaultValue="a" readOnly />)
      expect(field()).toHaveAttribute('readonly')
      expect(field()).not.toBeDisabled()
    })

    it('is off when disabled', () => {
      const { container } = render(<CodeEditor label="Config" defaultValue="a" disabled />)
      expect(field()).toBeDisabled()
      expect(container.firstChild).toHaveAttribute('aria-disabled', 'true')
      expect(screen.getByRole('button', { name: 'Find in editor' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Editor options' })).toBeDisabled()
      expect(field()).toHaveAccessibleDescription('Plain text, disabled.')
    })

    it('hides the find button and the options menu when asked', () => {
      render(<CodeEditor label="Config" showFind={false} showOptions={false} />)
      expect(screen.queryByRole('button', { name: 'Find in editor' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Editor options' })).not.toBeInTheDocument()
    })
  })

  describe('language and problems', () => {
    it('names the language in the status bar and says there are no problems', () => {
      render(<CodeEditor label="Config" language="json" defaultValue='{"a": 1}' />)
      expect(screen.getByText('JSON')).toBeInTheDocument()
      expect(screen.getByText('No problems')).toBeInTheDocument()
      expect(field()).not.toHaveAttribute('aria-invalid')
    })

    it('says nothing about problems for plain text', () => {
      render(<CodeEditor label="Config" defaultValue="anything {" />)
      expect(screen.queryByText('No problems')).not.toBeInTheDocument()
      expect(screen.getByText('Plain text')).toBeInTheDocument()
    })

    it('reports a problem where it is, and marks the field invalid', () => {
      render(
        <CodeEditor
          label="Config"
          language="json"
          defaultValue={'{\n  "a": nope\n}'}
          validate={() => ({ line: 2, column: 8, message: 'Not a value' })}
        />,
      )
      expect(field()).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Ln 2, Col 8', { selector: 'span.font-bold' })).toBeInTheDocument()
      expect(field()).toHaveAccessibleDescription(/Ln 2, Col 8 — Not a value/)
    })

    it('uses the built-in check for the language when `validate` is not given', () => {
      render(<CodeEditor label="Config" language="json" defaultValue="{" />)
      expect(field()).toHaveAttribute('aria-invalid', 'true')
      expect(screen.queryByText('No problems')).not.toBeInTheDocument()
    })

    it('underlines the token the problem points at', () => {
      const { container } = render(
        <CodeEditor label="Config" language="yaml" defaultValue={'a: "open'} />,
      )
      expect(container.querySelector('.decoration-wavy')).not.toBeNull()
    })

    it('underlines the last token when the problem is past the end of the line', () => {
      const { container } = render(
        <CodeEditor
          label="Config"
          language="json"
          defaultValue="x"
          validate={() => ({ line: 1, column: 99, message: 'Too far' })}
        />,
      )
      expect(container.querySelector('.decoration-wavy')).not.toBeNull()
    })

    it('uses the validator it is given, or none', () => {
      const validate = vi.fn((v: string) =>
        v ? null : ({ line: 1, column: 1, message: 'Required' } satisfies CodeDiagnostic),
      )
      const { rerender } = render(<CodeEditor label="Config" defaultValue="" validate={validate} />)
      expect(screen.getByText(/Required/)).toBeInTheDocument()
      rerender(<CodeEditor label="Config" defaultValue="" validate={false} />)
      expect(screen.queryByText(/Required/)).not.toBeInTheDocument()
      expect(screen.queryByText('No problems')).not.toBeInTheDocument()
    })

    it('tells the caller whenever the problem changes', async () => {
      const onDiagnosticChange = vi.fn()
      const user = userEvent.setup()
      render(
        <CodeEditor
          label="Config"
          language="json"
          defaultValue="{"
          onDiagnosticChange={onDiagnosticChange}
        />,
      )
      expect(onDiagnosticChange).toHaveBeenLastCalledWith(expect.objectContaining({ line: 1 }))
      await user.type(field(), '}')
      expect(onDiagnosticChange).toHaveBeenLastCalledWith(null)
    })

    it('describes the problem to a screen reader when the status bar is off', () => {
      render(
        <CodeEditor
          label="Config"
          language="json"
          defaultValue="{"
          options={{ statusBar: 'off' }}
        />,
      )
      expect(screen.getByText(/^Line 1, column \d+:/)).toHaveClass('sr-only')
    })
  })

  describe('the handle', () => {
    it('checks validity, focusing the field and raising an alert when it is not valid', () => {
      const ref = createRef<CodeEditorHandle>()
      const onInvalid = vi.fn()
      render(
        <CodeEditor
          ref={ref}
          label="Config"
          language="json"
          defaultValue="{"
          onInvalid={onInvalid}
        />,
      )
      let ok = true
      act(() => {
        ok = ref.current!.checkValid()
      })
      expect(ok).toBe(false)
      expect(field()).toHaveFocus()
      expect(onInvalid).toHaveBeenCalledWith(expect.objectContaining({ line: 1 }))
      expect(screen.getByRole('alert')).toHaveTextContent(/Code is invalid/)
    })

    it('says valid, quietly, when it is', () => {
      const ref = createRef<CodeEditorHandle>()
      render(<CodeEditor ref={ref} label="Config" language="json" defaultValue="{}" />)
      let ok = false
      act(() => {
        ok = ref.current!.checkValid()
      })
      expect(ok).toBe(true)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('focuses the field', () => {
      const ref = createRef<CodeEditorHandle>()
      render(<CodeEditor ref={ref} label="Config" />)
      act(() => ref.current!.focus())
      expect(field()).toHaveFocus()
    })
  })

  describe('the caret and the line numbers', () => {
    it('shows one number per line', () => {
      const { container } = render(<CodeEditor label="Config" defaultValue={'a\nb\nc'} />)
      const gutter = container.querySelector('[aria-hidden="true"].select-none')!
      expect(gutter.children).toHaveLength(3)
      expect(gutter).toHaveTextContent('123')
    })

    it('follows the caret in the status bar', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" />)
      expect(screen.getByText('Ln 1, Col 1')).toBeInTheDocument()
      await user.type(field(), 'ab{Enter}cde')
      expect(screen.getByText('Ln 2, Col 4')).toBeInTheDocument()
    })

    it('follows the caret when it moves without typing', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue={'abc\ndef'} />)
      await user.click(field())
      field().setSelectionRange(5, 5)
      fireEvent.select(field())
      expect(screen.getByText('Ln 2, Col 2')).toBeInTheDocument()
    })

    it('lights the number of the line the caret is on while the field has focus', async () => {
      const user = userEvent.setup()
      const { container } = render(<CodeEditor label="Config" defaultValue={'a\nb'} />)
      const numbers = () =>
        [...container.querySelectorAll('[aria-hidden="true"].select-none > div')].map((el) =>
          el.classList.contains('text-ink-strong'),
        )
      expect(numbers()).toEqual([false, false])
      // A click puts the caret at the end of the text.
      await user.click(field())
      expect(numbers()).toEqual([false, true])
      field().setSelectionRange(0, 0)
      fireEvent.select(field())
      expect(numbers()).toEqual([true, false])
      // Tab would indent, so leave by blurring.
      act(() => field().blur())
      expect(numbers()).toEqual([false, false])
    })

    it('marks the number of the line with the problem', () => {
      const { container } = render(
        <CodeEditor
          label="Config"
          language="json"
          defaultValue={'{\n  "a": nope\n}'}
          validate={() => ({ line: 2, column: 8, message: 'Not a value' })}
        />,
      )
      const gutter = container.querySelector('[aria-hidden="true"].select-none')!
      expect(gutter.children[1]).toHaveClass('text-danger-fg')
      expect(gutter.children[0]).not.toHaveClass('text-danger-fg')
    })

    it('draws indent guides for JSON and YAML only', () => {
      const text = '{\n    "a": 1\n}'
      const { container, rerender } = render(
        <CodeEditor label="Config" language="json" defaultValue={text} tabSize={2} />,
      )
      const guides = () =>
        [
          ...container.querySelectorAll<HTMLElement>('[aria-hidden="true"].whitespace-pre > div'),
        ].map((el) => el.style.backgroundImage)
      expect(guides()[1]).toContain('repeating-linear-gradient')
      expect(guides()[0]).toBe('')
      rerender(<CodeEditor label="Config" language="csv" defaultValue={text} tabSize={2} />)
      expect(guides()[1]).toBe('')
    })
  })

  describe('display options', () => {
    it('has switches for word wrap, line numbers and the status bar', async () => {
      const user = userEvent.setup()
      const { container } = render(<CodeEditor label="Config" defaultValue="a" />)
      const toggle = async (name: string) => {
        await user.click(screen.getByRole('button', { name: 'Editor options' }))
        await user.click(screen.getByRole('switch', { name }))
        await user.keyboard('{Escape}')
      }
      expect(field()).toHaveAttribute('wrap', 'off')
      await toggle('Word wrap')
      expect(field()).toHaveAttribute('wrap', 'soft')
      expect(container.querySelector('.whitespace-pre-wrap')).not.toBeNull()

      await toggle('Line numbers')
      expect(container.querySelector('.select-none')).toBeNull()

      await toggle('Status bar')
      expect(screen.queryByText('Ln 1, Col 1')).not.toBeInTheDocument()
    })

    it('starts from the options it is given and follows a change to them', () => {
      const { rerender, container } = render(
        <CodeEditor
          label="Config"
          defaultValue="a"
          options={{ wordWrap: 'on', lineNumbers: 'off', statusBar: false }}
        />,
      )
      expect(field()).toHaveAttribute('wrap', 'soft')
      expect(container.querySelector('.select-none')).toBeNull()
      expect(screen.queryByText('Ln 1, Col 1')).not.toBeInTheDocument()
      rerender(
        <CodeEditor
          label="Config"
          defaultValue="a"
          options={{ wordWrap: 'off', lineNumbers: 'on', statusBar: true }}
        />,
      )
      expect(field()).toHaveAttribute('wrap', 'off')
      expect(container.querySelector('.select-none')).not.toBeNull()
      expect(screen.getByText('Ln 1, Col 1')).toBeInTheDocument()
    })

    it('measures wrapped lines so the numbers stay level', () => {
      const { container } = render(
        <CodeEditor label="Config" defaultValue={'a\nb'} options={{ wordWrap: 'on' }} />,
      )
      const gutter = container.querySelector('[aria-hidden="true"].select-none')!
      expect((gutter.children[0] as HTMLElement).style.height).toBe('20px')
    })
  })

  describe('keys', () => {
    it('indents with Tab by tabSize spaces, through the browser’s own editing', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="a" tabSize={4} />)
      await user.click(field())
      await user.keyboard('{Tab}')
      expect(execCommand).toHaveBeenCalledWith('insertText', false, '    ')
    })

    it('falls back to setting the text itself where the browser refuses', async () => {
      execCommand.mockReturnValue(false)
      const onChange = vi.fn()
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="a" onValueChange={onChange} />)
      await user.click(field())
      await user.keyboard('{Tab}')
      expect(onChange).toHaveBeenLastCalledWith('a  ')
      expect(field()).toHaveValue('a  ')
    })

    it('indents every line a selection touches', () => {
      render(<CodeEditor label="Config" defaultValue={'a\nb'} />)
      field().focus()
      field().setSelectionRange(0, 3)
      fireEvent.keyDown(field(), { key: 'Tab' })
      expect(execCommand).toHaveBeenLastCalledWith('insertText', false, '  a\n  b')
    })

    it('outdents every line a selection touches with Shift+Tab', () => {
      render(<CodeEditor label="Config" defaultValue={'  a\n  b'} />)
      field().focus()
      field().setSelectionRange(0, 7)
      fireEvent.keyDown(field(), { key: 'Tab', shiftKey: true })
      expect(execCommand).toHaveBeenLastCalledWith('insertText', false, 'a\nb')
    })

    it('does nothing for Shift+Tab where there is no indent to remove', () => {
      render(<CodeEditor label="Config" defaultValue="a" />)
      fireEvent.keyDown(field(), { key: 'Tab', shiftKey: true })
      expect(execCommand).not.toHaveBeenCalled()
    })

    it('lets Tab leave after Escape, and takes it again on the way back in', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="a" />)
      await user.click(field())
      await user.keyboard('{Escape}{Tab}')
      expect(execCommand).not.toHaveBeenCalled()
      expect(field()).not.toHaveFocus()
      await user.click(field())
      await user.keyboard('{Tab}')
      expect(execCommand).toHaveBeenCalledTimes(1)
    })

    it('keeps the indent on a new line, and indents deeper after a bracket', () => {
      const { rerender } = render(<CodeEditor label="Config" defaultValue="  a" />)
      field().focus()
      field().setSelectionRange(3, 3)
      fireEvent.keyDown(field(), { key: 'Enter' })
      expect(execCommand).toHaveBeenLastCalledWith('insertText', false, '\n  ')

      rerender(
        <CodeEditor
          label="Config"
          defaultValue="  a"
          key="again"
          value="{"
          onValueChange={() => {}}
        />,
      )
      field().focus()
      field().setSelectionRange(1, 1)
      fireEvent.keyDown(field(), { key: 'Enter' })
      expect(execCommand).toHaveBeenLastCalledWith('insertText', false, '\n  ')
    })

    it('leaves Enter to the browser when there is no indent, or a modifier is held', () => {
      render(<CodeEditor label="Config" defaultValue="a" />)
      field().focus()
      field().setSelectionRange(1, 1)
      fireEvent.keyDown(field(), { key: 'Enter' })
      expect(execCommand).not.toHaveBeenCalled()
    })

    it('ignores Enter with Shift or Ctrl', () => {
      render(<CodeEditor label="Config" defaultValue="  a" />)
      field().focus()
      field().setSelectionRange(3, 3)
      fireEvent.keyDown(field(), { key: 'Enter', shiftKey: true })
      fireEvent.keyDown(field(), { key: 'Enter', ctrlKey: true })
      expect(execCommand).not.toHaveBeenCalled()
    })

    it('does not handle keys at all while read only', () => {
      render(<CodeEditor label="Config" defaultValue="  a" readOnly />)
      field().setSelectionRange(3, 3)
      fireEvent.keyDown(field(), { key: 'Tab' })
      fireEvent.keyDown(field(), { key: 'Enter' })
      expect(execCommand).not.toHaveBeenCalled()
    })

    it('continues a YAML block', () => {
      render(<CodeEditor label="Config" language="yaml" defaultValue="items:" />)
      field().focus()
      field().setSelectionRange(6, 6)
      fireEvent.keyDown(field(), { key: 'Enter' })
      expect(execCommand).toHaveBeenLastCalledWith('insertText', false, '\n  ')
    })
  })

  describe('find and replace', () => {
    const findBox = () => screen.getByRole('searchbox', { name: 'Find' })

    it('opens from the button and counts the matches, current one first', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue={'cat\nCat\ndog'} />)
      await user.click(screen.getByRole('button', { name: 'Find in editor' }))
      expect(screen.getByText('0 results')).toBeInTheDocument()
      await user.type(findBox(), 'cat')
      expect(screen.getByText('1 of 2')).toBeInTheDocument()
      expect(document.querySelector('[data-current-search="true"]')).not.toBeNull()
      await user.click(screen.getByRole('button', { name: 'Next match' }))
      expect(screen.getByText('2 of 2')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Next match' }))
      expect(screen.getByText('1 of 2')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Previous match' }))
      expect(screen.getByText('2 of 2')).toBeInTheDocument()
    })

    it('says when nothing matches', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="a" />)
      await user.click(screen.getByRole('button', { name: 'Find in editor' }))
      await user.type(findBox(), 'zzz')
      expect(screen.getByText('No results')).toBeInTheDocument()
    })

    it('opens with Ctrl+F or Cmd+F, replace with Ctrl+H, and closes with Escape', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="a" />)
      fireEvent.keyDown(field(), { key: 'f', ctrlKey: true })
      expect(findBox()).toBeInTheDocument()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
      fireEvent.keyDown(field(), { key: 'h', metaKey: true })
      expect(screen.getByRole('textbox', { name: 'Replace with' })).toBeInTheDocument()
    })

    it('replaces the current match, then all of them', async () => {
      const onChange = vi.fn()
      const user = userEvent.setup()
      render(<Controlled initial={'cat, cat, cat'} onValueChange={onChange} />)
      fireEvent.keyDown(field(), { key: 'h', ctrlKey: true })
      await user.type(findBox(), 'cat')
      await user.type(screen.getByRole('textbox', { name: 'Replace with' }), 'dog')
      const replace = screen
        .getAllByRole('button', { name: 'Replace' })
        .find((b) => !b.hasAttribute('aria-expanded'))!
      await user.click(replace)
      expect(onChange).toHaveBeenLastCalledWith('dog, cat, cat')
      await user.click(screen.getByRole('button', { name: 'All' }))
      expect(onChange).toHaveBeenLastCalledWith('dog, dog, dog')
    })

    it('steps past a replacement that matches the search itself', async () => {
      const user = userEvent.setup()
      render(<Controlled initial={'cat cat'} />)
      fireEvent.keyDown(field(), { key: 'h', ctrlKey: true })
      await user.type(findBox(), 'cat')
      await user.type(screen.getByRole('textbox', { name: 'Replace with' }), 'cat')
      const replace = screen
        .getAllByRole('button', { name: 'Replace' })
        .find((b) => !b.hasAttribute('aria-expanded'))!
      await user.click(replace)
      expect(screen.getByText('2 of 2')).toBeInTheDocument()
    })

    it('replaces in an uncontrolled editor too', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="cat" />)
      fireEvent.keyDown(field(), { key: 'h', ctrlKey: true })
      await user.type(findBox(), 'cat')
      await user.type(screen.getByRole('textbox', { name: 'Replace with' }), 'dog')
      await user.click(screen.getByRole('button', { name: 'All' }))
      expect(field()).toHaveValue('dog')
    })

    it('offers no replace while read only', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="cat" readOnly />)
      await user.click(screen.getByRole('button', { name: 'Find in editor' }))
      expect(screen.queryByRole('button', { name: 'Replace' })).not.toBeInTheDocument()
    })

    it('does not open on a disabled editor', () => {
      render(<CodeEditor label="Config" defaultValue="a" disabled />)
      fireEvent.keyDown(field(), { key: 'f', ctrlKey: true })
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    })

    it('hands focus back to where it was when the bar closes', async () => {
      const user = userEvent.setup()
      render(<CodeEditor label="Config" defaultValue="a" />)
      await user.click(field())
      fireEvent.keyDown(field(), { key: 'f', ctrlKey: true })
      await user.keyboard('{Escape}')
      await vi.waitFor(() => expect(field()).toHaveFocus())
    })
  })
})

describe('CodeEditor options', () => {
  it('returns focus to the button when Escape closes the menu', async () => {
    render(<Controlled />)
    const button = screen.getByRole('button', { name: 'Editor options' })
    await userEvent.click(button)
    await userEvent.tab()
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })
})
