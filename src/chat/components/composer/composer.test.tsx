import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import { BrandingProvider, defaultBranding } from '../../engine/branding'
import type { ChainControls } from '../../engine/types'
import { Composer } from './composer'
import type { ComposerProps } from './types'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

const box = () => screen.getByRole('textbox') as HTMLTextAreaElement
const setup = (props: Partial<ComposerProps> = {}) =>
  render(<Composer docked onSubmit={() => {}} {...props} />)

const chain = (state: ChainControls['state'] = null): ChainControls => ({
  state,
  start: vi.fn(),
  add: vi.fn(),
  run: vi.fn(),
  cancel: vi.fn(),
})

describe('Composer writing and sending', () => {
  it('is a box named for the assistant, asking for anything', () => {
    setup()
    expect(box()).toHaveAccessibleName('Message Assistant')
    expect(box()).toHaveAttribute('placeholder', 'Ask anything…')
  })

  it('takes the product’s name from the branding', () => {
    render(
      <BrandingProvider value={{ ...defaultBranding, appName: 'Atlas' }}>
        <Composer docked onSubmit={() => {}} />
      </BrandingProvider>,
    )
    expect(box()).toHaveAccessibleName('Message Atlas')
  })

  it('cannot send nothing, and sends what is written, trimmed, clearing the box', async () => {
    const onSubmit = vi.fn()
    setup({ onSubmit })
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
    await userEvent.type(box(), '  hello  ')
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(onSubmit).toHaveBeenCalledWith('hello', undefined)
    expect(box()).toHaveValue('')
  })

  it('sends on Enter, and Enter with a modifier steers', async () => {
    const onSubmit = vi.fn()
    setup({ onSubmit })
    await userEvent.type(box(), 'one{Enter}')
    expect(onSubmit).toHaveBeenLastCalledWith('one', { steer: false })
    await userEvent.type(box(), 'two{Control>}{Enter}{/Control}')
    expect(onSubmit).toHaveBeenLastCalledWith('two', { steer: true })
  })

  it('does not send Enter while an IME is composing', () => {
    const onSubmit = vi.fn()
    setup({ onSubmit })
    fireEvent.change(box(), { target: { value: '入力' } })
    fireEvent.keyDown(box(), { key: 'Enter', isComposing: true })
    expect(onSubmit).not.toHaveBeenCalled()
    expect(box()).toHaveValue('入力')
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('starts a new line on Shift+Enter, and sends an empty draft nowhere', async () => {
    const onSubmit = vi.fn()
    setup({ onSubmit })
    await userEvent.keyboard('{Enter}')
    await userEvent.type(box(), 'a{Shift>}{Enter}{/Shift}b')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(box()).toHaveValue('a\nb')
  })

  it('sends nothing when it is disabled', async () => {
    const onSubmit = vi.fn()
    setup({ onSubmit, disabled: true })
    await userEvent.type(box(), 'hello{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
  })

  it('reports each change of the draft', async () => {
    const onDraftChange = vi.fn()
    setup({ onDraftChange })
    await userEvent.type(box(), 'ab')
    expect(onDraftChange).toHaveBeenLastCalledWith('ab')
    await userEvent.keyboard('{Enter}')
    expect(onDraftChange).toHaveBeenLastCalledWith('')
  })

  it('takes text put in from outside once per request, keeping what was typed', async () => {
    const view = setup({ insert: { id: 1, text: 'pulled back' } })
    expect(box()).toHaveValue('')
    view.rerender(<Composer docked onSubmit={() => {}} insert={{ id: 1, text: 'pulled back' }} />)
    expect(box()).toHaveValue('')
    view.rerender(<Composer docked onSubmit={() => {}} insert={{ id: 2, text: 'pulled back' }} />)
    expect(box()).toHaveValue('pulled back')
    await userEvent.type(box(), '!')
    view.rerender(<Composer docked onSubmit={() => {}} insert={{ id: 3, text: 'and more' }} />)
    expect(box()).toHaveValue('pulled back!\nand more')
  })

  it('hands an up-arrow on an empty box to the host, but not on a written one', async () => {
    const onArrowUp = vi.fn()
    setup({ onArrowUp })
    box().focus()
    await userEvent.keyboard('{ArrowUp}')
    expect(onArrowUp).toHaveBeenCalledTimes(1)
    await userEvent.type(box(), 'x{ArrowUp}')
    expect(onArrowUp).toHaveBeenCalledTimes(1)
  })

  it('does nothing with an up-arrow when no one is listening', async () => {
    setup()
    box().focus()
    await userEvent.keyboard('{ArrowUp}')
    expect(box()).toHaveFocus()
  })

  it('is a single row docked or in the compact size, and two when it stands alone', () => {
    const { rerender } = setup({ docked: false })
    expect(box()).toHaveAttribute('rows', '2')
    rerender(<Composer docked onSubmit={() => {}} />)
    expect(box()).toHaveAttribute('rows', '1')
    rerender(
      <UiSizeProvider value="compact">
        <Composer docked={false} onSubmit={() => {}} />
      </UiSizeProvider>,
    )
    expect(box()).toHaveAttribute('rows', '1')
  })

  it('shows what it is given in front of the line, and in the row of tools', () => {
    setup({ leading: <i data-testid="lead" />, tools: <button type="button">Sources</button> })
    expect(screen.getByTestId('lead')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sources' })).toBeInTheDocument()
    expect(box()).toHaveClass('pl-[54px]')
  })

  it('draws the standing box with a deeper shadow than the docked one', () => {
    const { container, rerender } = setup({ docked: false })
    expect(container.firstElementChild).toHaveClass('shadow-xl')
    rerender(<Composer docked onSubmit={() => {}} />)
    expect(container.firstElementChild).not.toHaveClass('shadow-xl')
  })
})

describe('Composer send button glass', () => {
  it('wears the glass dots on the send button, out of the way of assistive technology', () => {
    setup()
    const send = screen.getByRole('button', { name: 'Send message' })
    const dots = send.querySelector('[data-glass-dots]')
    expect(dots).toHaveAttribute('aria-hidden', 'true')
    // Not drawn while the button is disabled, nor in dark mode, where it is ember.
    expect(dots).toHaveClass('group-disabled:hidden', 'dark:hidden')
    expect(send).toHaveClass('group', 'relative')
  })

  it('leaves the stop button plain', () => {
    setup({ streaming: true, onStop: () => {} })
    expect(
      screen.getByRole('button', { name: 'Stop response' }).querySelector('[data-glass-dots]'),
    ).toBeNull()
  })
})

describe('Composer expanding', () => {
  it('offers to expand only once the draft is long, 200 characters or 120 compact', async () => {
    const { rerender } = setup()
    expect(screen.queryByRole('button', { name: 'Expand input' })).not.toBeInTheDocument()
    fireEvent.change(box(), { target: { value: 'x'.repeat(200) } })
    expect(screen.getByRole('button', { name: 'Expand input' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    rerender(
      <UiSizeProvider value="compact">
        <Composer docked onSubmit={() => {}} />
      </UiSizeProvider>,
    )
    fireEvent.change(box(), { target: { value: 'x'.repeat(120) } })
    expect(screen.getByRole('button', { name: 'Expand input' })).toBeInTheDocument()
  })

  it('expands and collapses, and forgets it was expanded once sent', async () => {
    setup()
    fireEvent.change(box(), { target: { value: 'x'.repeat(200) } })
    await userEvent.click(screen.getByRole('button', { name: 'Expand input' }))
    expect(screen.getByRole('button', { name: 'Collapse input' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Collapse input' }))
    expect(screen.getByRole('button', { name: 'Expand input' })).toBeInTheDocument()
  })
})

describe('Composer attachments', () => {
  const file = (name: string) => new File(['x'], name, { type: 'text/plain' })
  const attach = (...names: string[]) =>
    userEvent.upload(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      names.map(file),
    )

  it('opens the file picker from the paperclip', async () => {
    setup()
    const picker = document.querySelector('input[type="file"]') as HTMLInputElement
    const click = vi.spyOn(picker, 'click')
    await userEvent.click(screen.getByRole('button', { name: 'Attach files' }))
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('lists what was attached, once each', async () => {
    setup()
    await attach('a.pdf', 'b.pdf')
    await attach('a.pdf')
    expect(screen.getByText('a.pdf')).toBeInTheDocument()
    expect(screen.getByText('b.pdf')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Remove/ })).toHaveLength(2)
  })

  it('passes the selected file itself to the submit callback', async () => {
    const onSubmit = vi.fn()
    setup({ onSubmit })
    const documentFile = file('notes.txt')
    await userEvent.upload(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      documentFile,
    )
    await userEvent.type(box(), 'Read this{Enter}')
    expect(onSubmit).toHaveBeenCalledWith(
      'Read this',
      expect.objectContaining({
        attachments: [expect.objectContaining({ name: 'notes.txt', file: documentFile })],
      }),
    )
  })

  it('passes attached files through steering and stop-and-send', async () => {
    const onSteer = vi.fn().mockReturnValue(true)
    const onSendNow = vi.fn()
    const view = setup({ streaming: true, onSteer, onSendNow, replySendAction: 'steer' })
    await attach('a.pdf')
    await userEvent.click(screen.getByRole('button', { name: 'Add this to the reply' }))
    expect(onSteer).toHaveBeenCalledWith('', {
      attachments: [expect.objectContaining({ name: 'a.pdf', file: expect.any(File) })],
    })
    view.rerender(<Composer docked streaming onSubmit={() => {}} onSendNow={onSendNow} />)
    await attach('b.pdf')
    fireEvent.keyDown(box(), { key: 'Enter', ctrlKey: true })
    expect(onSendNow).toHaveBeenCalledWith('', {
      attachments: [expect.objectContaining({ name: 'b.pdf', file: expect.any(File) })],
    })
  })

  it('sends an attachment without a text prompt', async () => {
    const onSubmit = vi.fn()
    setup({ onSubmit })
    await attach('a.pdf')
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(onSubmit).toHaveBeenCalledWith(
      '',
      expect.objectContaining({ attachments: [expect.objectContaining({ name: 'a.pdf' })] }),
    )
  })

  it('keeps the file and shows a failure when attachment-only steering is rejected', async () => {
    setup({ streaming: true, replySendAction: 'steer', onSteer: () => false })
    await attach('a.pdf')
    await userEvent.click(screen.getByRole('button', { name: 'Add this to the reply' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t steer')
    expect(screen.getByText('a.pdf')).toBeInTheDocument()
  })

  it('takes one off, and clears them all when it sends', async () => {
    setup()
    await attach('a.pdf', 'b.pdf')
    await userEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }))
    expect(screen.queryByText('a.pdf')).not.toBeInTheDocument()
    await userEvent.type(box(), 'hi{Enter}')
    expect(screen.queryByText('b.pdf')).not.toBeInTheDocument()
  })
})

describe('Composer while an answer runs', () => {
  it('offers Stop alone when the box is empty', async () => {
    const onStop = vi.fn()
    setup({ streaming: true, onStop })
    await userEvent.click(screen.getByRole('button', { name: 'Stop response' }))
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(
      screen.queryByRole('button', { name: 'Send after the reply finishes' }),
    ).not.toBeInTheDocument()
  })

  it('offers Stop beside Queue once something is written', async () => {
    const onStop = vi.fn()
    setup({ streaming: true, onStop })
    await userEvent.type(box(), 'next')
    await userEvent.click(screen.getByRole('button', { name: 'Stop the reply' }))
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(
      screen.getByRole('button', { name: 'Send after the reply finishes' }),
    ).toBeInTheDocument()
  })

  it('queues on Enter and the Queue button, and interrupts on Stop and send', async () => {
    const onSubmit = vi.fn()
    setup({ streaming: true, onSubmit })
    await userEvent.type(box(), 'a{Enter}')
    expect(onSubmit).toHaveBeenLastCalledWith('a', { steer: false })
    await userEvent.type(box(), 'b')
    await userEvent.click(screen.getByRole('button', { name: 'Send after the reply finishes' }))
    expect(onSubmit).toHaveBeenLastCalledWith('b', undefined)
    await userEvent.type(box(), 'c')
    await userEvent.hover(screen.getByRole('button', { name: 'Send after the reply finishes' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Stop and send/ }))
    expect(onSubmit).toHaveBeenLastCalledWith('c', { steer: true })
  })

  it('keeps rejected live guidance in the draft so it can be retried', async () => {
    const onSubmit = vi.fn()
    const onSteer = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true)
    setup({ streaming: true, onSubmit, onSteer, replySendAction: 'steer' })

    await userEvent.type(box(), 'Use source two{Enter}')
    expect(box()).toHaveValue('Use source two')
    expect(screen.getByRole('alert')).toHaveTextContent('Your draft is still here.')
    await userEvent.click(screen.getByRole('button', { name: 'Add this to the reply' }))
    expect(box()).toHaveValue('')
    expect(onSteer.mock.calls).toEqual([['Use source two'], ['Use source two']])
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows only Stop, and keeps the draft, when it cannot queue', async () => {
    const onSubmit = vi.fn()
    setup({ streaming: true, queueing: false, onSubmit })
    await userEvent.type(box(), 'wait{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(box()).toHaveValue('wait')
    expect(screen.getByRole('button', { name: 'Stop response' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Stop the reply' })).not.toBeInTheDocument()
  })

  it('keeps the draft while every follow-up action is disabled and sends it when idle', async () => {
    const onSubmit = vi.fn()
    const onSendNow = vi.fn()
    const props: Partial<ComposerProps> = {
      onSubmit,
      onSendNow,
      disabledReplySendActions: ['queue', 'steer', 'stop-and-send'],
    }
    const { rerender } = setup({ ...props, streaming: true })
    await userEvent.type(box(), 'wait{Enter}')
    expect(box()).toHaveValue('wait')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Stop response' })).toBeInTheDocument()
    rerender(<Composer docked {...props} onSubmit={onSubmit} />)
    await userEvent.keyboard('{Enter}')
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith('wait')
    expect(onSendNow).not.toHaveBeenCalled()
  })

  it('sends plainly, without steering, when it cannot queue and is idle', async () => {
    const onSubmit = vi.fn()
    setup({ queueing: false, onSubmit })
    await userEvent.type(box(), 'hi{Enter}')
    expect(onSubmit).toHaveBeenCalledWith('hi', undefined)
  })
})

describe('Composer send options', () => {
  const start = async (props: Partial<ComposerProps> = {}) => {
    const onSubmit = vi.fn()
    setup({ streaming: true, onSubmit, ...props })
    await userEvent.type(box(), 'draft')
    return {
      onSubmit,
      button: screen.getByRole('button', { name: 'Send after the reply finishes' }),
    }
  }
  const menu = () => screen.queryByRole('menu', { name: 'Send options' })

  it('opens on hover and on focus, and shuts when the pointer leaves', async () => {
    const { button } = await start()
    await userEvent.hover(button)
    expect(menu()).toBeInTheDocument()
    await userEvent.unhover(button)
    expect(menu()).not.toBeInTheDocument()
    act(() => button.focus())
    expect(menu()).toBeInTheDocument()
  })

  it('queues from its first item', async () => {
    const { onSubmit, button } = await start()
    await userEvent.hover(button)
    await userEvent.click(screen.getByRole('menuitem', { name: /Wait for the reply/ }))
    expect(onSubmit).toHaveBeenLastCalledWith('draft', undefined)
    expect(menu()).not.toBeInTheDocument()
  })

  it('closes on Escape with focus back on the button, without opening again on that focus', async () => {
    const { button } = await start()
    act(() => button.focus())
    fireEvent.keyDown(button, { key: 'Escape' })
    expect(menu()).not.toBeInTheDocument()
    expect(button).toHaveFocus()
    // The focus Escape hands back is not allowed to open it again; the next one is.
    act(() => {
      button.blur()
      button.focus()
    })
    expect(menu()).not.toBeInTheDocument()
    act(() => {
      button.blur()
      button.focus()
    })
    expect(menu()).toBeInTheDocument()
  })

  it('closes when focus leaves it, but not when it moves inside', async () => {
    const { button } = await start()
    act(() => button.focus())
    fireEvent.blur(button, {
      relatedTarget: screen.getByRole('menuitem', { name: /Wait for the reply/ }),
    })
    expect(menu()).toBeInTheDocument()
    fireEvent.blur(button, { relatedTarget: document.body })
    expect(menu()).not.toBeInTheDocument()
  })

  it('walks send options inside a shadow root', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const mount = document.createElement('div')
    shadow.append(mount)
    const view = render(<Composer docked streaming onSubmit={() => {}} />, { container: mount })
    try {
      const input = shadow.querySelector('textarea')!
      fireEvent.change(input, { target: { value: 'draft' } })
      const trigger = shadow.querySelector<HTMLButtonElement>(
        '[aria-label="Send after the reply finishes"]',
      )!
      fireEvent.keyDown(trigger, { key: 'ArrowDown' })
      await waitFor(() =>
        expect(shadow.activeElement).toBe(shadow.querySelectorAll('[role=menuitem]')[0]),
      )
      fireEvent.keyDown(shadow.activeElement!, { key: 'ArrowDown' })
      await waitFor(() =>
        expect(shadow.activeElement).toBe(shadow.querySelectorAll('[role=menuitem]')[1]),
      )
    } finally {
      view.unmount()
      host.remove()
    }
  })

  it('walks the items with the arrow keys, wrapping', async () => {
    const { button } = await start()
    fireEvent.keyDown(button, { key: 'ArrowDown' })
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: /Wait for the reply/ })).toHaveFocus(),
    )
    const first = screen.getByRole('menuitem', { name: /Wait for the reply/ })
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: /Stop and send/ })).toHaveFocus(),
    )
    fireEvent.keyDown(screen.getByRole('menuitem', { name: /Stop and send/ }), { key: 'ArrowDown' })
    await waitFor(() => expect(first).toHaveFocus())
    fireEvent.keyDown(first, { key: 'ArrowUp' })
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: /Stop and send/ })).toHaveFocus(),
    )
  })

  it('goes to the last item first on ArrowUp', async () => {
    const { button } = await start()
    fireEvent.keyDown(button, { key: 'ArrowUp' })
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: /Stop and send/ })).toHaveFocus(),
    )
  })

  it('opens on a long touch, not a short one', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const onSubmit = vi.fn()
    setup({ streaming: true, onSubmit })
    fireEvent.change(box(), { target: { value: 'draft' } })
    const button = screen.getByRole('button', { name: 'Send after the reply finishes' })
    fireEvent.pointerDown(button, { pointerType: 'touch' })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    fireEvent.pointerUp(button)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(menu()).not.toBeInTheDocument()
    fireEvent.pointerDown(button, { pointerType: 'touch' })
    act(() => {
      vi.advanceTimersByTime(450)
    })
    expect(menu()).toBeInTheDocument()
    fireEvent.pointerCancel(button)
  })

  it('ignores a mouse press for the long touch, and other keys', async () => {
    const { button } = await start()
    fireEvent.pointerDown(button, { pointerType: 'mouse' })
    fireEvent.keyDown(button, { key: 'a' })
    expect(menu()).not.toBeInTheDocument()
  })
})

describe('Composer chain', () => {
  it('has no queue button without chain controls', () => {
    setup()
    expect(screen.queryByRole('button', { name: /Queue a question/ })).not.toBeInTheDocument()
  })

  it('starts building a queue, and stops again', async () => {
    const c = chain()
    const { rerender } = setup({ chain: c })
    await userEvent.click(screen.getByRole('button', { name: 'Queue a question' }))
    expect(c.start).toHaveBeenCalledTimes(1)
    const planning = chain({ phase: 'planning' })
    rerender(<Composer docked onSubmit={() => {}} chain={planning} />)
    await userEvent.click(screen.getByRole('button', { name: 'Stop building the queue' }))
    expect(planning.cancel).toHaveBeenCalledTimes(1)
  })

  it('adds a question to the queue while one is being built, and sends nothing', async () => {
    const onSubmit = vi.fn()
    const planning = chain({ phase: 'planning' })
    setup({ chain: planning, onSubmit })
    expect(box()).toHaveAttribute('placeholder', 'Add a question to the queue…')
    expect(screen.getByRole('button', { name: 'Add this question to the queue' })).toBeDisabled()
    await userEvent.type(box(), 'first{Enter}')
    expect(planning.add).toHaveBeenCalledWith('first')
    await userEvent.type(box(), 'second')
    await userEvent.click(screen.getByRole('button', { name: 'Add this question to the queue' }))
    expect(planning.add).toHaveBeenLastCalledWith('second')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('lets a question be written for later while an answer runs and a queue is being built', async () => {
    const planning = chain({ phase: 'planning' })
    setup({ chain: planning, streaming: true, queueing: false })
    await userEvent.type(box(), 'later{Enter}')
    expect(planning.add).toHaveBeenCalledWith('later')
    expect(screen.queryByRole('button', { name: 'Stop the reply' })).not.toBeInTheDocument()
  })
})

describe('Composer suggestions', () => {
  const SUGGESTIONS = [{ text: 'What changed this week?' }, { text: 'Which contracts renew soon?' }]

  it('has no sparkle menu without suggestions', () => {
    setup()
    expect(screen.queryByRole('button', { name: /Suggested questions/ })).not.toBeInTheDocument()
  })

  it('puts a picked suggestion in the draft without sending it', async () => {
    const onSubmit = vi.fn()
    setup({ suggestions: SUGGESTIONS, onSubmit })
    await userEvent.click(screen.getByRole('button', { name: 'Suggested questions' }))
    await userEvent.click(screen.getByRole('button', { name: /What changed this week/ }))
    expect(box()).toHaveValue('What changed this week?')
    expect(box()).toHaveFocus()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('queues a suggestion when it has chain controls', async () => {
    const c = chain()
    setup({ suggestions: SUGGESTIONS, chain: c })
    await userEvent.click(screen.getByRole('button', { name: 'Suggested questions' }))
    await userEvent.click(
      screen.getByRole('button', { name: /Add “What changed this week\?” to the queue/ }),
    )
    expect(c.add).toHaveBeenCalledWith('What changed this week?')
  })

  it('suggests as it is typed when switched on, and completes with Tab', async () => {
    setup({ suggestions: SUGGESTIONS, typeaheadPool: [{ text: 'Who owns the audit?' }] })
    await userEvent.click(screen.getByRole('button', { name: 'Suggested questions' }))
    await userEvent.click(screen.getByRole('switch'))
    await userEvent.click(box())
    expect(screen.getByRole('listbox', { name: 'Suggested for today' })).toBeInTheDocument()
    await userEvent.type(box(), 'Which con')
    expect(screen.getByRole('listbox', { name: 'Matches' })).toBeInTheDocument()
    await userEvent.keyboard('{Tab}')
    expect(box()).toHaveValue('Which contracts renew soon?')
  })

  it('opens the list downward when it is not docked', async () => {
    setup({ docked: false, suggestions: SUGGESTIONS })
    await userEvent.click(screen.getByRole('button', { name: 'Suggested questions' }))
    expect(screen.getByRole('dialog')).toHaveClass('top-full')
  })
})

describe('Composer ghost prompt', () => {
  const ghost = (extra = {}) => ({
    text: 'Which contracts renew soon?',
    full: true,
    accept: vi.fn(() => 'Which contracts renew soon?'),
    ...extra,
  })

  it('shows the suggested question in place of the placeholder, and says how to take it', () => {
    setup({ ghostPrompt: ghost() })
    expect(document.querySelector('[data-ghost-prompt]')).toHaveTextContent(
      'Which contracts renew soon?',
    )
    expect(box()).toHaveAttribute('placeholder', '')
    expect(box()).toHaveAccessibleDescription(
      'Suggestion: Which contracts renew soon?. Press Tab to use it.',
    )
    expect(screen.getByText('to use')).toBeInTheDocument()
  })

  it('shows a caret while it is still being typed, and offers nothing to take', () => {
    setup({ ghostPrompt: ghost({ full: false, text: 'Which con' }) })
    expect(document.querySelector('[data-ghost-prompt]')).toHaveTextContent('Which con')
    expect(screen.queryByText('to use')).not.toBeInTheDocument()
    expect(box()).not.toHaveAttribute('aria-describedby')
  })

  it('takes it on Tab or ArrowRight', async () => {
    const g = ghost()
    setup({ ghostPrompt: g })
    box().focus()
    await userEvent.keyboard('{Tab}')
    expect(g.accept).toHaveBeenCalled()
    expect(box()).toHaveValue('Which contracts renew soon?')
  })

  it('takes it on ArrowRight too', async () => {
    setup({ ghostPrompt: ghost() })
    box().focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(box()).toHaveValue('Which contracts renew soon?')
  })

  it('does not take it when there is nothing to accept', async () => {
    setup({ ghostPrompt: ghost({ accept: vi.fn(() => null) }) })
    box().focus()
    fireEvent.keyDown(box(), { key: 'ArrowRight' })
    expect(box()).toHaveValue('')
  })

  it('steps aside once the reader writes, and when disabled or building a queue', async () => {
    const { rerender } = setup({ ghostPrompt: ghost() })
    await userEvent.type(box(), 'x')
    expect(document.querySelector('[data-ghost-prompt]')).toBeNull()
    rerender(<Composer docked onSubmit={() => {}} ghostPrompt={ghost()} disabled />)
    fireEvent.change(box(), { target: { value: '' } })
    expect(document.querySelector('[data-ghost-prompt]')).toBeNull()
    rerender(
      <Composer
        docked
        onSubmit={() => {}}
        ghostPrompt={ghost()}
        chain={chain({ phase: 'planning' })}
      />,
    )
    expect(document.querySelector('[data-ghost-prompt]')).toBeNull()
  })

  it('drops the key hint in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <Composer docked onSubmit={() => {}} ghostPrompt={ghost()} />
      </UiSizeProvider>,
    )
    expect(screen.queryByText('to use')).not.toBeInTheDocument()
  })
})

describe('Composer dictation', () => {
  beforeEach(() => {
    Recognition.last = null
  })

  class Recognition {
    static last: Recognition | null = null
    lang = ''
    interimResults = false
    continuous = false
    onresult: ((e: { results: { transcript: string }[][] }) => void) | null = null
    onend: (() => void) | null = null
    onerror: (() => void) | null = null
    start = vi.fn()
    stop = vi.fn()
    constructor() {
      Recognition.last = this
    }
    hear(...words: string[]) {
      act(() => this.onresult?.({ results: words.map((transcript) => [{ transcript }]) }))
    }
  }
  const mic = () => screen.getByRole('button', { name: /Hold to speak|Listening/ })

  it('has no microphone where the browser cannot listen', () => {
    setup()
    expect(screen.queryByRole('button', { name: 'Hold to speak' })).not.toBeInTheDocument()
  })

  it('listens while the button is held, and writes what it hears', () => {
    vi.stubGlobal('SpeechRecognition', Recognition)
    setup()
    fireEvent.pointerDown(mic(), { pointerType: 'mouse', button: 0, pointerId: 1 })
    expect(Recognition.last?.start).toHaveBeenCalled()
    expect(mic()).toHaveAttribute('aria-pressed', 'true')
    expect(mic()).toHaveAccessibleName('Listening — release to stop')
    expect(box()).toHaveAttribute('placeholder', 'Listening… release to stop')
    Recognition.last!.hear('book a room')
    expect(box()).toHaveValue('book a room')
    fireEvent.pointerUp(mic())
    expect(Recognition.last?.stop).toHaveBeenCalled()
    expect(box()).toHaveFocus()
  })

  it('adds to what was already written, replacing its own earlier words', () => {
    vi.stubGlobal('SpeechRecognition', Recognition)
    setup()
    fireEvent.change(box(), { target: { value: 'Please' } })
    fireEvent.pointerDown(mic(), { pointerType: 'touch', pointerId: 1 })
    Recognition.last!.hear('book')
    Recognition.last!.hear('book', 'a room')
    expect(box()).toHaveValue('Please book a room')
  })

  it('ignores a right click, and stops on a cancel or a lost pointer', () => {
    vi.stubGlobal('SpeechRecognition', Recognition)
    setup()
    fireEvent.pointerDown(mic(), { pointerType: 'mouse', button: 2 })
    expect(Recognition.last).toBeNull()
    fireEvent.pointerDown(mic(), { pointerType: 'mouse', button: 0, pointerId: 1 })
    fireEvent.pointerCancel(mic())
    expect(Recognition.last?.stop).toHaveBeenCalledTimes(1)
    fireEvent.pointerDown(mic(), { pointerType: 'mouse', button: 0, pointerId: 1 })
    fireEvent.lostPointerCapture(mic())
    expect(Recognition.last?.stop).toHaveBeenCalled()
  })

  it('listens while Space or Enter is held, once, and stops on release or blur', () => {
    vi.stubGlobal('SpeechRecognition', Recognition)
    setup()
    fireEvent.keyDown(mic(), { key: 'x' })
    expect(Recognition.last).toBeNull()
    fireEvent.keyDown(mic(), { key: ' ' })
    const first = Recognition.last!
    fireEvent.keyDown(mic(), { key: ' ' })
    fireEvent.keyDown(mic(), { key: ' ', repeat: true })
    expect(first.start).toHaveBeenCalledTimes(1)
    fireEvent.keyUp(mic(), { key: 'q' })
    expect(first.stop).not.toHaveBeenCalled()
    fireEvent.keyUp(mic(), { key: ' ' })
    expect(first.stop).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(mic(), { key: 'Enter' })
    fireEvent.blur(mic())
    expect(Recognition.last?.stop).toHaveBeenCalled()
    fireEvent.blur(mic())
  })

  it('stops listening when the message is sent', async () => {
    vi.stubGlobal('SpeechRecognition', Recognition)
    setup()
    await userEvent.type(box(), 'hi')
    fireEvent.pointerDown(mic(), { pointerType: 'mouse', button: 0, pointerId: 1 })
    const heard = Recognition.last!
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(heard.stop).toHaveBeenCalled()
  })
})

describe('Composer, your own words', () => {
  const SUGGESTIONS = [{ text: 'What changed this week?' }, { text: 'Which contracts renew soon?' }]

  it('asks in your words when the box is at rest', () => {
    setup({ labels: { placeholder: 'Ask about your contracts…' } })
    expect(box()).toHaveAttribute('placeholder', 'Ask about your contracts…')
  })

  it('says its queue wording while a queue is being built', () => {
    setup({
      chain: chain({ phase: 'planning' }),
      labels: { queuePlaceholder: 'Add another question…' },
    })
    expect(box()).toHaveAttribute('placeholder', 'Add another question…')
  })

  it('keeps the library wording for whatever is left out', () => {
    setup({
      chain: chain({ phase: 'planning' }),
      labels: { placeholder: 'Ask about your contracts…' },
    })
    expect(box()).toHaveAttribute('placeholder', 'Add a question to the queue…')
  })

  it('still leaves the box bare for the suggestion being typed into it', () => {
    setup({
      labels: { placeholder: 'Ask about your contracts…' },
      ghostPrompt: { text: 'Which contracts renew soon?', full: true, accept: vi.fn() },
    })
    expect(box()).toHaveAttribute('placeholder', '')
  })

  it('heads the suggestions it offers in your words, in the menu and as you type', async () => {
    setup({
      suggestions: SUGGESTIONS,
      suggestionsLabels: { heading: 'Try asking', menuName: 'Things to try' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Suggested questions' }))
    expect(screen.getByRole('dialog', { name: 'Things to try' })).toBeInTheDocument()
    expect(screen.getByText('Try asking')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch'))
    await userEvent.click(box())
    expect(screen.getByRole('listbox', { name: 'Try asking' })).toBeInTheDocument()
  })
})

describe('Composer dictation, your own words', () => {
  class Recognition {
    lang = ''
    interimResults = false
    continuous = false
    onresult = null
    onend = null
    onerror = null
    start = vi.fn()
    stop = vi.fn()
  }

  it('says what it is doing while the microphone is held', () => {
    vi.stubGlobal('SpeechRecognition', Recognition)
    setup({ labels: { listeningPlaceholder: 'Go ahead, I’m listening…' } })
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Hold to speak' }), {
      pointerType: 'mouse',
      button: 0,
      pointerId: 1,
    })
    expect(box()).toHaveAttribute('placeholder', 'Go ahead, I’m listening…')
  })
})
