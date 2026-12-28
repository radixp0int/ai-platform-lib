import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { QueueDock } from './queue-dock'

const noop = () => {}

describe('QueueDock with two editors open', () => {
  it('keeps the queue waiting at whichever comes first', async () => {
    const user = userEvent.setup()
    const onEditing = vi.fn()
    render(
      <QueueDock
        items={[
          { id: 1, text: 'alpha' },
          { id: 2, text: 'bravo' },
        ]}
        busy
        held={false}
        onSendNow={noop}
        onEdit={noop}
        onEditing={onEditing}
        onMove={noop}
        onRemove={noop}
        onClear={noop}
        onResume={noop}
        onHold={noop}
      />,
    )
    await user.click(screen.getByText('alpha'))
    await user.click(screen.getByText('bravo'))
    expect(onEditing).toHaveBeenLastCalledWith(1)

    // Saving the second must not release the first.
    await user.click(screen.getAllByRole('button', { name: 'Save' })[1])
    expect(onEditing).toHaveBeenLastCalledWith(1)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onEditing).toHaveBeenLastCalledWith(null)
  })
})
