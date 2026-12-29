import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Persona } from '../../engine/types'
import { PersonaMenu } from './persona-menu'

const PERSONAS: Persona[] = [
  { id: 'general', name: 'General', hint: 'Everyday questions' },
  { id: 'legal', name: 'Legal', hint: 'Contracts and policy' },
]

const setup = (props: Partial<Parameters<typeof PersonaMenu>[0]> = {}) =>
  render(
    <PersonaMenu
      personas={PERSONAS}
      personaId="general"
      onPersonaChange={() => {}}
      compact={false}
      {...props}
    />,
  )

describe('PersonaMenu', () => {
  it('shows the chosen persona on its trigger', () => {
    setup({ personaId: 'legal' })
    expect(screen.getAllByRole('button', { name: /Persona: Legal/ }).length).toBeGreaterThan(0)
    expect(screen.getByText('Legal')).toBeInTheDocument()
  })

  it('falls back to the first persona when the one given is not in the list', () => {
    setup({ personaId: 'missing' })
    expect(screen.getAllByRole('button', { name: 'Persona: General' }).length).toBeGreaterThan(0)
  })

  it('draws one icon button when compact, and two triggers otherwise', () => {
    const { unmount } = setup({ compact: true })
    expect(screen.getAllByRole('button')).toHaveLength(1)
    unmount()
    setup({ compact: false })
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it.each([true, false])(
    'opens a listbox of personas (compact %s) and closes it again',
    async (compact) => {
      setup({ compact })
      const trigger = screen.getAllByRole('button')[0]
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await userEvent.click(trigger)
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByRole('listbox', { name: 'Chat persona' })).toBeInTheDocument()
      await userEvent.click(trigger)
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    },
  )

  it('opens from the labelled pill too', async () => {
    setup()
    await userEvent.click(screen.getAllByRole('button')[1])
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('marks the chosen persona, and shows each one’s hint', async () => {
    setup({ personaId: 'legal' })
    await userEvent.click(screen.getAllByRole('button')[0])
    expect(screen.getByRole('option', { name: /Legal/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('option', { name: /General/ })).toHaveAttribute(
      'aria-selected',
      'false',
    )
    expect(screen.getByText('Contracts and policy')).toBeInTheDocument()
  })

  it('reports the persona chosen and closes', async () => {
    const onChange = vi.fn()
    setup({ onPersonaChange: onChange })
    await userEvent.click(screen.getAllByRole('button')[0])
    await userEvent.click(screen.getByRole('button', { name: /Legal/ }))
    expect(onChange).toHaveBeenCalledWith('legal')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('closes on a press outside, not on one inside', async () => {
    setup()
    await userEvent.click(screen.getAllByRole('button')[0])
    fireEvent.mouseDown(screen.getByRole('listbox'))
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})

describe('PersonaMenu and Escape', () => {
  it('closes from inside the list and returns focus to the trigger', async () => {
    const outer = vi.fn()
    render(
      <div onKeyDown={(event) => !event.defaultPrevented && outer(event.key)}>
        <PersonaMenu personas={PERSONAS} personaId="general" onPersonaChange={() => {}} compact />
      </div>,
    )
    const trigger = screen.getByRole('button', { name: 'Persona: General' })
    await userEvent.click(trigger)
    await userEvent.tab()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
    // Claimed: what is around the menu does not take the press as its own.
    expect(outer).not.toHaveBeenCalledWith('Escape')
  })

  it('closes when focus is elsewhere', async () => {
    setup({ compact: true })
    await userEvent.click(screen.getByRole('button'))
    ;(document.activeElement as HTMLElement).blur()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
