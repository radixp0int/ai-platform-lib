import { act, fireEvent, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatEvent } from '../../engine/chatEngine'
import { mountWidget, type WidgetHandle } from './mount'

const handles: WidgetHandle[] = []
afterEach(async () => {
  for (const h of handles.splice(0)) h.destroy()
  await act(async () => {
    await Promise.resolve()
  })
  document.head.innerHTML = ''
  document.body.innerHTML = ''
})

const content = {
  responder: async function* (): AsyncGenerator<ChatEvent> {
    yield { type: 'done' }
  },
  branding: { appName: 'Atlas', modelName: 'Atlas 1', disclaimer: 'Check it.' },
  starters: [],
  sidePanels: [],
  useProfile: () => ({ name: 'Ada' }) as never,
}

async function mount(
  options: Partial<Parameters<typeof mountWidget>[1]> = {},
  widgetContent: Partial<Parameters<typeof mountWidget>[0]> = {},
) {
  let handle!: WidgetHandle
  await act(async () => {
    handle = mountWidget({ ...content, ...widgetContent }, { cssText: '.x{color:red}', ...options })
  })
  handles.push(handle)
  return handle
}
const host = () => document.querySelector('[data-chat-widget]') as HTMLElement

describe('mountWidget', () => {
  it('puts a host node in the page with the widget in its shadow root, under the stylesheet given', async () => {
    await mount()
    expect(host().parentElement).toBe(document.body)
    const shadow = host().shadowRoot!
    expect(shadow.querySelector('style')?.textContent).toBe('.x{color:red}')
    expect(shadow.querySelector('button[aria-label^="Chat with Atlas"]')).not.toBeNull()
  })

  it('mounts into another element when it is given one', async () => {
    const target = document.createElement('section')
    document.body.appendChild(target)
    await mount({ target })
    expect(host().parentElement).toBe(target)
  })

  it('loads the fonts into the page once, however many widgets there are', async () => {
    await mount()
    await mount()
    const links = [...document.head.querySelectorAll('link')]
    expect(links.map((l) => l.rel)).toEqual(['preconnect', 'preconnect', 'stylesheet'])
    expect(links[2].href).toContain('fonts.googleapis.com/css2')
    expect(links[1].crossOrigin).toBe('')
  })

  it('opens, closes and re-themes through its handle', async () => {
    const handle = await mount({
      themeClass: 'chat-theme-deep',
      zIndex: 700,
      position: 'bottom-left',
    })
    const dialog = () => host().shadowRoot!.querySelector('[role="dialog"]')!
    expect(dialog()).toHaveAttribute('inert')
    await act(async () => handle.open())
    expect(dialog()).not.toHaveAttribute('inert')
    await act(async () => handle.close())
    expect(dialog()).toHaveAttribute('inert')
    await act(async () => handle.setTheme('dark'))
    expect(host().shadowRoot!.querySelector('[data-chat-overlay-root]')).toHaveClass(
      'dark',
      'chat-theme-deep',
    )
    expect(dialog()).toHaveClass('left-5')
    expect((dialog() as HTMLElement).style.zIndex).toBe('700')
  })

  it('takes a theme to start in', async () => {
    await mount({ theme: 'dark' })
    expect(host().shadowRoot!.querySelector('[data-chat-overlay-root]')).toHaveClass('dark')
  })

  it('hands a selected file through the widget to the responder', async () => {
    const responder = vi.fn(async function* () {
      yield { type: 'done' as const, fullText: 'Received' }
    })
    const handle = await mount({}, { responder })
    await act(async () => handle.open())
    const root = host().shadowRoot!
    const panel = within(root.querySelector<HTMLElement>('[role="dialog"]')!)
    const file = new File(['actual file'], 'report.txt', { type: 'text/plain' })
    fireEvent.change(root.querySelector('input[type="file"]')!, { target: { files: [file] } })
    fireEvent.change(panel.getByRole('textbox'), { target: { value: 'Read it' } })
    fireEvent.click(panel.getByRole('button', { name: 'Send message' }))
    expect(responder).toHaveBeenCalledWith('Read it', expect.any(AbortSignal), {
      attachments: [expect.objectContaining({ name: 'report.txt', file })],
    })
    expect(panel.getByText('report.txt')).toBeInTheDocument()
    expect(await panel.findByText('Received')).toBeInTheDocument()
  })

  it('restores saved feedback and applies the host wording', async () => {
    const handle = await mount(
      {},
      {
        initialMessages: [
          {
            id: 7,
            serverId: 'answer-7',
            role: 'assistant',
            content: 'Saved answer',
            vote: 'down',
            streaming: false,
          },
        ],
        messageLabels: { poorResponse: 'Not helpful' },
        composerLabels: { placeholder: 'Ask Atlas' },
      },
    )
    await act(async () => handle.open())
    const panel = within(host().shadowRoot!.querySelector<HTMLElement>('[role="dialog"]')!)
    expect(panel.getByRole('button', { name: 'Not helpful' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(panel.getByRole('textbox')).toHaveAttribute('placeholder', 'Ask Atlas')
  })

  it('loads a different saved chat through the handle without carrying over a previous vote', async () => {
    const handle = await mount(
      {},
      { initialMessages: [{ id: 1, role: 'assistant', content: 'First', streaming: false }] },
    )
    await act(async () => handle.open())
    const panel = () => within(host().shadowRoot!.querySelector<HTMLElement>('[role="dialog"]')!)
    fireEvent.click(panel().getByRole('button', { name: 'Good response' }))
    await act(async () =>
      handle.loadHistory([
        { id: 1, role: 'assistant', content: 'Second', vote: 'down', streaming: false },
      ]),
    )
    expect(panel().getByText('Second')).toBeInTheDocument()
    expect(panel().getByRole('button', { name: 'Good response' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(panel().getByRole('button', { name: 'Poor response' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('routes surface actions to the host and replaces the surface on regenerate', async () => {
    const action = vi.fn()
    let attempt = 0
    const handle = await mount(
      {},
      {
        responder: async function* () {
          yield { type: 'assistant-surface', surface: { surfaceId: `form-${++attempt}` } }
          yield { type: 'done' }
        },
        renderAssistantSurface: (message) =>
          message.surfaceReferences?.map(({ surfaceId }) => (
            <button type="button" key={surfaceId} onClick={() => action(surfaceId)}>
              Submit {surfaceId}
            </button>
          )),
      },
    )
    await act(async () => handle.open())
    const panel = within(host().shadowRoot!.querySelector<HTMLElement>('[role="dialog"]')!)
    fireEvent.change(panel.getByRole('textbox'), { target: { value: 'Show a form' } })
    fireEvent.click(panel.getByRole('button', { name: 'Send message' }))

    fireEvent.click(await panel.findByRole('button', { name: 'Submit form-1' }))
    expect(action).toHaveBeenCalledExactlyOnceWith('form-1')
    expect(panel.queryByRole('button', { name: 'Copy response' })).not.toBeInTheDocument()

    fireEvent.click(panel.getByRole('button', { name: 'Regenerate response' }))
    fireEvent.click(await panel.findByRole('button', { name: 'Submit form-2' }))
    expect(panel.queryByRole('button', { name: 'Submit form-1' })).not.toBeInTheDocument()
    expect(action.mock.calls).toEqual([['form-1'], ['form-2']])
  })

  it('removes itself from the page when it is destroyed, not before the current work is done', async () => {
    const handle = await mount()
    handle.destroy()
    expect(host()).not.toBeNull()
    await act(async () => {
      await Promise.resolve()
    })
    expect(document.querySelector('[data-chat-widget]')).toBeNull()
    handles.length = 0
  })

  it('does nothing through a handle that is no longer connected', async () => {
    const handle = await mount()
    handle.destroy()
    await act(async () => {
      await Promise.resolve()
    })
    expect(() => {
      handle.open()
      handle.close()
      handle.setTheme('light')
    }).not.toThrow()
    handles.length = 0
  })
})
