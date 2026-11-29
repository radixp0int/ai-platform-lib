import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ConversationPanel } from './conversation-panel'

const link = (id: string, title: string) => ({ id, title, href: `#${id}` })

describe('ConversationPanel', () => {
  it('searches what it is told to, beyond the groups on show', async () => {
    render(
      <ConversationPanel
        sections={[{ label: 'Today', items: [link('a', 'Alpha')] }]}
        searchable={[link('a', 'Alpha'), link('z', 'Zulu, from last month')]}
      />,
    )
    expect(screen.queryByText('Zulu, from last month')).toBeNull()
    await userEvent.type(screen.getByRole('searchbox'), 'zulu')
    expect(screen.getByRole('link', { name: /Zulu/ })).toHaveAttribute('href', '#z')
    expect(screen.queryByRole('link', { name: /Alpha/ })).toBeNull()
  })
})
