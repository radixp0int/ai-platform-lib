import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import { FollowupChips } from './followup-chips'

const ITEMS = ['Summarise it', 'Show sources', 'Draft a reply', 'Translate it', 'Shorten it']

describe('FollowupChips', () => {
  it('lists the follow-ups, and asks the one picked', async () => {
    const onPick = vi.fn()
    render(<FollowupChips items={ITEMS.slice(0, 2)} onSelect={onPick} />)
    expect(screen.getByRole('list', { name: 'Suggested follow-ups' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show sources' }))
    expect(onPick).toHaveBeenCalledWith('Show sources')
  })

  it('cannot be picked when disabled', async () => {
    const onPick = vi.fn()
    render(<FollowupChips items={ITEMS.slice(0, 2)} onSelect={onPick} disabled />)
    await userEvent.click(screen.getByRole('button', { name: 'Show sources' }))
    expect(onPick).not.toHaveBeenCalled()
  })

  it('shows three and folds the rest behind a toggle', async () => {
    render(<FollowupChips items={ITEMS} onSelect={() => {}} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    await userEvent.click(screen.getByRole('button', { name: '+2 more' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    await userEvent.click(screen.getByRole('button', { name: 'Show fewer' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('has no toggle when they all fit', () => {
    render(<FollowupChips items={ITEMS.slice(0, 3)} onSelect={() => {}} />)
    expect(screen.queryByRole('button', { name: /more/ })).not.toBeInTheDocument()
  })

  it('shows two in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <FollowupChips items={ITEMS} onSelect={() => {}} />
      </UiSizeProvider>,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('button', { name: '+3 more' })).toBeInTheDocument()
  })
})
