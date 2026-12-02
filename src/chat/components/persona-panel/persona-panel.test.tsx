import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BrandingProvider, defaultBranding } from '../../engine/branding'
import type { Persona, PromptTemplate } from '../../engine/types'
import { PersonaPanel } from './persona-panel'

const PERSONAS: Persona[] = [
  { id: 'general', name: 'General', hint: 'Everyday questions' },
  { id: 'legal', name: 'Legal', hint: 'Contracts and policy' },
]
const TEMPLATES: PromptTemplate[] = [
  { id: 'b', priority: 2, label: 'Compliance', body: 'Never give legal advice.' },
  { id: 'a', priority: 1, body: 'You are helpful.' },
]

const setup = (props: Partial<Parameters<typeof PersonaPanel>[0]> = {}) =>
  render(
    <PersonaPanel
      personas={PERSONAS}
      personaId="legal"
      onPersonaChange={() => {}}
      templates={TEMPLATES}
      {...props}
    />,
  )

describe('PersonaPanel', () => {
  it('shows the chosen persona and what it is for', () => {
    setup()
    expect(screen.getByRole('combobox', { name: 'Persona' })).toHaveValue('legal')
    expect(screen.getByText('Contracts and policy')).toBeInTheDocument()
  })

  it('falls back to the first persona when the one given is not there', () => {
    setup({ personaId: 'missing' })
    expect(screen.getByRole('combobox')).toHaveValue('general')
    expect(screen.getByText('Everyday questions')).toBeInTheDocument()
  })

  it('says nothing about a persona when there are none', () => {
    setup({ personas: [] })
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    expect(screen.queryByText('Contracts and policy')).not.toBeInTheDocument()
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
  })

  it('reports another persona chosen', async () => {
    const onPersonaChange = vi.fn()
    setup({ onPersonaChange })
    await userEvent.selectOptions(screen.getByRole('combobox'), 'general')
    expect(onPersonaChange).toHaveBeenCalledWith('general')
  })

  it('stacks the prompt layers in priority order, not the order given', () => {
    setup()
    const layers = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(layers.map((li) => li.querySelector('textarea')?.value)).toEqual([
      'You are helpful.',
      'Never give legal advice.',
    ])
    expect(layers.map((li) => li.querySelector('label')?.textContent)).toEqual([
      '1Prompt template',
      '2Compliance',
    ])
  })

  it('shows each layer read-only, named by its label', () => {
    setup()
    const box = screen.getByRole('textbox', { name: /Compliance/ })
    expect(box).toHaveAttribute('readonly')
  })

  it('says so when there is no prompt template, naming the product', () => {
    const { rerender } = setup({ templates: [] })
    expect(
      screen.getByText(/No prompt template\. Assistant answers on the persona alone\./),
    ).toBeInTheDocument()
    rerender(
      <BrandingProvider value={{ ...defaultBranding, appName: 'Atlas' }}>
        <PersonaPanel
          personas={PERSONAS}
          personaId="legal"
          onPersonaChange={() => {}}
          templates={[]}
        />
      </BrandingProvider>,
    )
    expect(screen.getByText(/Atlas answers on the persona alone/)).toBeInTheDocument()
  })
})
