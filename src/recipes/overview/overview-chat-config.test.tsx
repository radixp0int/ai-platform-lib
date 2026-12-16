import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CHAT_SETUP, type ChatSetup } from './chat-config.fixtures'
import { OverviewChatConfig } from './overview-chat-config'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})

function setup() {
  const value = structuredClone(DEFAULT_CHAT_SETUP)
  const onChange = vi.fn()
  render(<OverviewChatConfig setup={value} onChange={onChange} />)
  return { value, onChange, user: userEvent.setup({ pointerEventsCheck: 0 }) }
}

describe('chat configuration/template relationships', () => {
  it('reassigns a template without overwriting other templates or changing the original state', async () => {
    const { value, onChange, user } = setup()
    const before = structuredClone(value)
    await user.click(screen.getByRole('button', { name: 'Edit and assign for Grounded answers' }))
    const form = within(screen.getByRole('dialog', { name: 'Edit prompt template' }))
    await user.click(form.getByRole('checkbox', { name: 'Research assistant' }))
    await user.click(form.getByRole('checkbox', { name: 'Vendor review' }))
    await user.click(form.getByRole('button', { name: 'Save prompt template' }))
    const next: ChatSetup = onChange.mock.calls[0][0]
    expect(next.configurations.find((config) => config.id === 'research')!.templateIds).toEqual([])
    expect(
      next.configurations.find((config) => config.id === 'policy')!.templateIds.toSorted(),
    ).toEqual(['concise', 'grounded'])
    expect(
      next.configurations.find((config) => config.id === 'vendor')!.templateIds.toSorted(),
    ).toEqual(['grounded', 'review'])
    expect(next.templates).toEqual(value.templates)
    expect(value).toEqual(before)
  })

  it('edits model settings and template selection for only the chosen configuration', async () => {
    const { value, onChange, user } = setup()
    const before = structuredClone(value)
    await user.click(screen.getByRole('button', { name: 'Edit for Research assistant' }))
    const form = within(screen.getByRole('dialog', { name: 'Edit chat configuration' }))
    await user.click(form.getByRole('combobox', { name: 'Model' }))
    await user.click(screen.getByRole('option', { name: 'GPT-4.1 mini' }))
    fireEvent.change(form.getByRole('spinbutton', { name: 'Retrieved chunks (top K)' }), {
      target: { value: '7' },
    })
    await user.click(form.getByRole('checkbox', { name: 'Contract review' }))
    await user.click(form.getByRole('button', { name: 'Save chat config' }))
    const next: ChatSetup = onChange.mock.calls[0][0]
    expect(next.configurations[0]).toMatchObject({
      id: 'research',
      model: 'GPT-4.1 mini',
      topK: 7,
      templateIds: ['grounded', 'review'],
    })
    expect(next.configurations.slice(1)).toEqual(value.configurations.slice(1))
    expect(next.templates).toEqual(value.templates)
    expect(value).toEqual(before)
  })

  it('rejects a blank name or invalid retrieval value, and cancels without saving', async () => {
    const { onChange, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Create chat config' }))
    const form = within(screen.getByRole('dialog', { name: 'Create chat configuration' }))
    expect(form.getByRole('button', { name: 'Save chat config' })).toBeDisabled()
    fireEvent.change(form.getByRole('textbox', { name: 'Configuration name' }), {
      target: { value: 'New config' },
    })
    const chunks = form.getByRole('spinbutton', { name: 'Retrieved chunks (top K)' })
    fireEvent.change(chunks, { target: { value: '0' } })
    await user.click(form.getByRole('button', { name: 'Save chat config' }))
    expect(chunks).toBeInvalid()
    expect(onChange).not.toHaveBeenCalled()
    await user.click(form.getByRole('button', { name: 'Cancel' }))
    expect(
      screen.queryByRole('dialog', { name: 'Create chat configuration' }),
    ).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })
})
