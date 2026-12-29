import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatEvent } from '../../engine/chatEngine'
import { useCite } from '../../engine/citations'
import type { Source } from '../../engine/types'
import { ChatWidget, type WidgetController } from './chat-widget'

// The panel is its own component with its own tests. Here it is a stand-in that
// shows what the widget hands it, and lets a test act the way the panel would.
type PanelProps = {
  messages: { id: number; role: string }[]
  expanded: boolean
  citation: { activeId: number; sources: Source[] } | null
  scopeChips?: unknown
  scopeUnit?: string
  features?: unknown
  profile: unknown
  onSubmit: (text: string) => void
  onFeedback?: unknown
  onRetry: unknown
  onRegenerate?: unknown
  filterMinSources?: number
  onSelectCitation: (id: number) => void
  onCloseCitation: () => void
  onReset: () => void
  onToggleExpand: () => void
  onMinimize: () => void
  onClose: () => void
}
let panel: PanelProps
vi.mock('./widget-panel', () => ({
  WidgetPanel: (props: PanelProps) => {
    panel = props
    const cite = useCite()
    return (
      <div
        data-testid="panel"
        data-expanded={String(props.expanded)}
        data-citation={props.citation?.activeId ?? ''}
      >
        <span data-testid="count">{props.messages.length}</span>
        <button type="button" onClick={() => props.onSubmit('hello')}>
          send
        </button>
        <button
          type="button"
          onClick={() =>
            cite(
              [
                { id: 1, title: 'A', markdown: '' },
                { id: 2, title: 'B', markdown: '' },
              ],
              1,
            )
          }
        >
          cite
        </button>
        <button type="button" onClick={() => props.onSelectCitation(2)}>
          select
        </button>
        <button type="button" onClick={props.onCloseCitation}>
          closecite
        </button>
        <button type="button" onClick={props.onReset}>
          newchat
        </button>
        <button type="button" onClick={props.onToggleExpand}>
          expand
        </button>
        <button type="button" onClick={props.onMinimize}>
          minimize
        </button>
        <button type="button" onClick={props.onClose}>
          close
        </button>
      </div>
    )
  },
}))

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.className = ''
})

const responder = async function* (): AsyncGenerator<ChatEvent> {
  yield { type: 'content', delta: 'Hi there' }
  yield { type: 'done' }
}

const BRANDING = { appName: 'Atlas', modelName: 'Atlas 1', disclaimer: 'Check it.' }
function setup(props: Partial<Parameters<typeof ChatWidget>[0]> = {}) {
  const controller: WidgetController = { current: null }
  const ui = (p: Partial<Parameters<typeof ChatWidget>[0]> = {}) => (
    <ChatWidget
      responder={responder}
      branding={BRANDING}
      starters={[]}
      sidePanels={[]}
      useProfile={() => ({ name: 'Ada' }) as never}
      initialTheme="light"
      position="bottom-right"
      zIndex={500}
      controller={controller}
      {...props}
      {...p}
    />
  )
  const view = render(ui())
  return {
    controller,
    ...view,
    rerenderWith: (p: Partial<Parameters<typeof ChatWidget>[0]>) => view.rerender(ui(p)),
  }
}
const launcher = () => screen.getByRole('button', { name: /Chat with Atlas|Close chat/ })
const dialog = () => screen.getByRole('dialog', { hidden: true })
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name, hidden: true }))
const settle = async () => {
  await waitFor(() => expect(panel.messages.some((m) => m.role === 'assistant')).toBe(true))
  await act(async () => {
    await new Promise((r) => setTimeout(r, 20))
  })
}

describe('ChatWidget launcher and panel', () => {
  it('is a closed launcher named for the product, and a panel nobody can reach yet', () => {
    setup()
    expect(launcher()).toHaveAccessibleName('Chat with Atlas')
    expect(launcher()).toHaveAttribute('aria-expanded', 'false')
    expect(dialog()).toHaveAttribute('inert')
    expect(dialog()).toHaveAccessibleName('Atlas chat')
  })

  it('takes another launcher label', () => {
    setup({ launcherLabel: 'Ask us' })
    expect(screen.getByRole('button', { name: 'Ask us' })).toBeInTheDocument()
  })

  it('opens and closes from the launcher', async () => {
    setup()
    await userEvent.click(launcher())
    expect(launcher()).toHaveAccessibleName('Close chat')
    expect(launcher()).toHaveAttribute('aria-expanded', 'true')
    expect(dialog()).not.toHaveAttribute('inert')
    await userEvent.click(launcher())
    expect(dialog()).toHaveAttribute('inert')
  })

  it('expands the launcher to show its label while the thread is empty and the panel closed', async () => {
    setup()
    expect(launcher()).toHaveClass('ui-launcher--expandable')
    await userEvent.click(launcher())
    expect(launcher()).not.toHaveClass('ui-launcher--expandable')
  })

  it('sits at the bottom right or the bottom left', () => {
    const { rerenderWith } = setup()
    expect(dialog()).toHaveClass('right-5', 'origin-bottom-right')
    expect(launcher().parentElement).toHaveClass('right-5')
    rerenderWith({ position: 'bottom-left' })
    expect(dialog()).toHaveClass('left-5', 'origin-bottom-left')
    expect(launcher()).toHaveClass('flex-row-reverse')
  })

  it('stacks at the z-index it is given, and gives overlays the one above', () => {
    const { container } = setup({ zIndex: 900 })
    expect(dialog()).toHaveStyle({ zIndex: '900' })
    expect(
      container
        .querySelector<HTMLElement>('[data-chat-overlay-root]')!
        .style.getPropertyValue('--chat-overlay-z'),
    ).toBe('901')
  })

  it('wears the brand theme class and the dark mode it is given', () => {
    const { container, rerenderWith } = setup({
      themeClass: 'chat-theme-deep',
      initialTheme: 'dark',
    })
    const root = container.querySelector('[data-chat-overlay-root]')!
    expect(root).toHaveClass('chat-theme-deep', 'dark')
    rerenderWith({ initialTheme: 'light' })
    expect(root).toHaveClass('chat-theme-deep')
  })

  it('draws a plain disc and an X once open, and the avatar on the sphere for another mark', async () => {
    const { container } = setup({ assistantAvatar: 'bust' as never })
    expect(container.querySelector('[data-avatar]')).toBeInTheDocument()
    await userEvent.click(launcher())
    expect(container.querySelector('button [data-avatar]')).toBeNull()
  })

  it('lets the sphere itself be the mark for the orb', () => {
    const { container } = setup({ assistantAvatar: 'orb' })
    expect(container.querySelector('button > span.ui-orb')).toBeInTheDocument()
  })
})

describe('ChatWidget handle', () => {
  it('opens, closes and re-themes from outside, and lets go when it unmounts', () => {
    const { controller, container, unmount } = setup()
    act(() => controller.current!.open())
    expect(dialog()).not.toHaveAttribute('inert')
    act(() => controller.current!.close())
    expect(dialog()).toHaveAttribute('inert')
    act(() => controller.current!.setTheme('dark'))
    expect(container.querySelector('[data-chat-overlay-root]')).toHaveClass('dark')
    unmount()
    expect(controller.current).toBeNull()
  })
})

describe('ChatWidget thread', () => {
  it('hands the host’s onFeedback to the panel', () => {
    const onFeedback = vi.fn()
    setup({ onFeedback })
    expect(panel.onFeedback).toBe(onFeedback)
  })

  it('offers regenerate as the same ask-again that Retry runs', () => {
    setup()
    expect(panel.onRegenerate).toBeTypeOf('function')
    expect(panel.onRegenerate).toBe(panel.onRetry)
  })

  it('hands the host’s filterMinSources to the panel', () => {
    setup({ filterMinSources: 10 })
    expect(panel.filterMinSources).toBe(10)
  })

  it('keeps the conversation when minimised, and ends it when closed', async () => {
    setup()
    press('send')
    await settle()
    act(() => press('minimize'))
    expect(screen.getByTestId('count')).toHaveTextContent('2')
    act(() => press('close'))
    expect(screen.getByTestId('count')).toHaveTextContent('0')
  })

  it('starts a new chat, clearing the thread and any reference', async () => {
    setup()
    press('send')
    await settle()
    act(() => press('cite'))
    act(() => press('newchat'))
    expect(screen.getByTestId('count')).toHaveTextContent('0')
    expect(screen.getByTestId('panel')).toHaveAttribute('data-citation', '')
  })

  it('hands the panel the profile, scope and features the host’s hooks give', () => {
    setup({
      useProfile: () => ({ name: 'Grace' }) as never,
      useScope: () => ({ chips: [{ kind: 'scope', label: 'All' }], unit: 'documents' }),
      useFeatures: () => ({ queue: false }),
    })
    expect(panel.profile).toEqual({ name: 'Grace' })
    expect(panel.scopeChips).toEqual([{ kind: 'scope', label: 'All' }])
    expect(panel.scopeUnit).toBe('documents')
    expect(panel.features).toEqual({ queue: false })
  })

  it('has no scope and every feature when the host gives no hooks', () => {
    setup()
    expect(panel.scopeChips).toBeUndefined()
    expect(panel.features).toEqual({})
  })
})

describe('ChatWidget unread', () => {
  it('counts an answer that landed while the panel was shut, and clears it when opened', async () => {
    setup()
    press('send')
    await settle()
    expect(
      screen.getByRole('button', { name: 'Chat with Atlas — 1 new reply' }),
    ).toBeInTheDocument()
    expect(document.querySelector('.bg-notify')).toBeInTheDocument()
    await userEvent.click(launcher())
    expect(screen.getByRole('button', { name: 'Close chat' })).toBeInTheDocument()
    expect(document.querySelector('.bg-notify')).toBeNull()
    await userEvent.click(launcher())
    expect(screen.getByRole('button', { name: 'Chat with Atlas' })).toBeInTheDocument()
  })

  it('says “replies” for more than one', async () => {
    setup()
    press('send')
    await settle()
    press('send')
    await waitFor(() =>
      expect(panel.messages.filter((m) => m.role === 'assistant')).toHaveLength(2),
    )
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20))
    })
    expect(
      screen.getByRole('button', { name: 'Chat with Atlas — 2 new replies' }),
    ).toBeInTheDocument()
  })

  it('puts the badge on the left when the launcher does', async () => {
    setup({ position: 'bottom-left' })
    press('send')
    await settle()
    expect(document.querySelector('.bg-notify')).toHaveClass('-left-0.5')
  })

  it('does not count a reply that is still arriving', () => {
    const slow = async function* (): AsyncGenerator<ChatEvent> {
      yield { type: 'content', delta: 'partial' }
      await new Promise(() => {})
    }
    setup({ responder: slow })
    press('send')
    expect(screen.getByRole('button', { name: 'Chat with Atlas' })).toBeInTheDocument()
  })
})

describe('ChatWidget references', () => {
  it('opens a reference in the wide layout, and follows the one picked', () => {
    setup()
    act(() => press('cite'))
    expect(screen.getByTestId('panel')).toHaveAttribute('data-expanded', 'true')
    expect(screen.getByTestId('panel')).toHaveAttribute('data-citation', '1')
    expect(dialog()).toHaveClass('h-[94dvh]')
    act(() => press('select'))
    expect(screen.getByTestId('panel')).toHaveAttribute('data-citation', '2')
  })

  it('closes the reference on its own, keeping the wide layout', () => {
    setup()
    act(() => press('cite'))
    act(() => press('closecite'))
    expect(screen.getByTestId('panel')).toHaveAttribute('data-citation', '')
    expect(screen.getByTestId('panel')).toHaveAttribute('data-expanded', 'true')
  })

  it('has nothing to select when no reference is open', () => {
    setup()
    act(() => press('select'))
    expect(screen.getByTestId('panel')).toHaveAttribute('data-citation', '')
  })

  it('drops the reference when it shrinks back to the narrow panel, and widens again', () => {
    setup()
    act(() => press('cite'))
    act(() => press('expand'))
    expect(screen.getByTestId('panel')).toHaveAttribute('data-expanded', 'false')
    expect(screen.getByTestId('panel')).toHaveAttribute('data-citation', '')
    expect(dialog()).toHaveClass('h-[660px]')
    act(() => press('expand'))
    expect(screen.getByTestId('panel')).toHaveAttribute('data-expanded', 'true')
  })

  it('narrows and drops the reference when the chat is closed', () => {
    setup()
    act(() => press('cite'))
    act(() => press('close'))
    expect(screen.getByTestId('panel')).toHaveAttribute('data-expanded', 'false')
    expect(screen.getByTestId('panel')).toHaveAttribute('data-citation', '')
  })
})

describe('ChatWidget and Escape', () => {
  it('minimizes, keeps the conversation and returns focus to the launcher', async () => {
    setup()
    const launcher = document.querySelector<HTMLElement>('.ui-launcher')!
    fireEvent.click(launcher)
    screen.getByRole('button', { name: 'send', hidden: true }).focus()
    await userEvent.keyboard('{Escape}')
    expect(launcher).toHaveAttribute('aria-expanded', 'false')
    expect(launcher).toHaveFocus()
  })
})
