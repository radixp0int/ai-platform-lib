import { act } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatEvent } from '../../engine/chatEngine'
import { mountWidget, type WidgetHandle } from './mount'

// The panel has its own tests; mounting only has to put the widget in place.
vi.mock('./widget-panel', () => ({ WidgetPanel: () => <div data-testid="panel" /> }))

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

async function mount(options: Partial<Parameters<typeof mountWidget>[1]> = {}) {
  let handle!: WidgetHandle
  await act(async () => {
    handle = mountWidget(content, { cssText: '.x{color:red}', ...options })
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
