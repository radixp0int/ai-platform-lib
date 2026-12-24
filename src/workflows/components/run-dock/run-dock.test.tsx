import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RunDock } from './run-dock'
import { RunDockAttention } from './run-dock-attention'
import { RunDockStages } from './run-dock-stages'
import type { RunDockPanel, RunDockProps, RunDockSegment } from './types'

const SEGMENTS: RunDockSegment[] = ['done', 'done', 'current', 'upcoming', 'upcoming']
const run: RunDockProps['run'] = {
  label: 'Approve · stage 3 of 5',
  segments: SEGMENTS,
  title: 'Where the run is',
  aside: '12 min in',
  content: <p>Stage detail</p>,
}
const attention: NonNullable<RunDockProps['attention']> = {
  counts: [
    { count: 1, label: 'Needs approval', tone: 'needs' },
    { count: 2, label: 'Errors', tone: 'danger' },
  ],
  aside: 'since 09:14',
  content: <p>Attention detail</p>,
}

function Dock(props: Partial<RunDockProps> & { start?: RunDockPanel | null }) {
  const { start = null, ...rest } = props
  const [open, setOpen] = useState<RunDockPanel | null>(start)
  return (
    <RunDock
      run={run}
      attention={attention}
      {...rest}
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        rest.onOpenChange?.(next)
      }}
    />
  )
}

const pill = () => screen.getByRole('group', { name: 'Run progress' })

describe('RunDock pill', () => {
  it('is a group naming where the run is, with the sheets closed', () => {
    render(<Dock />)
    expect(within(pill()).getByRole('button', { name: /Approve · stage 3 of 5/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('takes another name and a class', () => {
    const { container } = render(<Dock label="Progress" className="mine" />)
    expect(screen.getByRole('group', { name: 'Progress' })).toBeInTheDocument()
    expect(container.firstElementChild).toHaveClass('mine')
  })

  it('shows what needs a look beside it, with a count for each kind', () => {
    render(<Dock />)
    const button = screen.getByRole('button', { name: /Needs approval/ })
    expect(button).toHaveTextContent('1')
    expect(button).toHaveTextContent('2')
    expect(button).toHaveTextContent('Errors')
  })

  it('leaves the attention button out when nothing needs a look', () => {
    const { rerender } = render(<Dock attention={undefined} />)
    expect(within(pill()).getAllByRole('button')).toHaveLength(1)
    rerender(
      <Dock
        attention={{ ...attention, counts: [{ count: 0, label: 'Errors', tone: 'danger' }] }}
      />,
    )
    expect(within(pill()).getAllByRole('button')).toHaveLength(1)
  })

  it('draws one segment per stage up to eight, and a single bar past that', () => {
    const { container, rerender } = render(<Dock />)
    expect(container.querySelectorAll('[role="group"] i')).toHaveLength(5)
    const many: RunDockSegment[] = [
      'done',
      'done',
      'current',
      ...Array<RunDockSegment>(7).fill('upcoming'),
    ]
    rerender(<Dock run={{ ...run, segments: many }} />)
    const bar = container.querySelector('[role="group"] span[aria-hidden] i')!
    expect(bar).toHaveStyle({ width: '20%' })
    expect(container.querySelectorAll('[role="group"] i')).toHaveLength(2)
  })

  it('draws a failed stage in the bar past eight too, and none when the run is over', () => {
    const failed: RunDockSegment[] = [
      ...Array<RunDockSegment>(4).fill('done'),
      'failed',
      ...Array<RunDockSegment>(4).fill('upcoming'),
    ]
    const { container, rerender } = render(<Dock run={{ ...run, segments: failed }} />)
    expect(container.querySelectorAll('[role="group"] span[aria-hidden] i')).toHaveLength(2)
    const allDone = Array<RunDockSegment>(9).fill('done')
    rerender(<Dock run={{ ...run, segments: allDone }} />)
    expect(container.querySelectorAll('[role="group"] span[aria-hidden] i')).toHaveLength(1)
  })
})

describe('RunDock sheets', () => {
  it('opens the run sheet from its button, and closes it from the same one', async () => {
    const onOpenChange = vi.fn()
    render(<Dock onOpenChange={onOpenChange} />)
    const button = screen.getByRole('button', { name: /Approve/ })
    await userEvent.click(button)
    const sheet = screen.getByRole('dialog', { name: 'Where the run is' })
    expect(sheet).toHaveTextContent('Stage detail')
    expect(sheet).toHaveTextContent('12 min in')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAttribute('aria-controls', sheet.id)
    await userEvent.click(button)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onOpenChange).toHaveBeenLastCalledWith(null)
  })

  it('opens the attention sheet, titled “Needs attention” unless told another', async () => {
    const { unmount } = render(<Dock />)
    await userEvent.click(screen.getByRole('button', { name: /Needs approval/ }))
    expect(screen.getByRole('dialog', { name: 'Needs attention' })).toHaveTextContent(
      'Attention detail',
    )
    unmount()
    render(<Dock attention={{ ...attention, title: 'Look at these' }} />)
    await userEvent.click(screen.getByRole('button', { name: /Needs approval/ }))
    expect(screen.getByRole('dialog', { name: 'Look at these' })).toBeInTheDocument()
  })

  it('swaps one sheet for the other', async () => {
    render(<Dock start="run" />)
    await userEvent.click(screen.getByRole('button', { name: /Needs approval/ }))
    expect(screen.getByRole('dialog', { name: 'Needs attention' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Where the run is' })).not.toBeInTheDocument()
  })

  it('shows no attention sheet when nothing needs attention, even if asked to', () => {
    render(<Dock start="attention" attention={undefined} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes on its button, giving focus back to the half that opened it', async () => {
    render(<Dock start="attention" />)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Needs approval/ })).toHaveFocus()
  })

  it('closes on Escape, giving focus to the run half, and keeps the key from anything behind', () => {
    const outer = vi.fn()
    render(
      <div onKeyDown={outer}>
        <Dock start="run" />
      </div>,
    )
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Approve/ })).toHaveFocus()
    expect(outer).not.toHaveBeenCalled()
  })

  it('leaves Escape alone when no sheet is open, and other keys when one is', () => {
    const outer = vi.fn()
    render(
      <div onKeyDown={outer}>
        <Dock />
      </div>,
    )
    fireEvent.keyDown(pill(), { key: 'Escape' })
    expect(outer).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: /Approve/ }))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'a' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows no aside when it has none', async () => {
    render(<Dock run={{ ...run, aside: undefined }} />)
    await userEvent.click(screen.getByRole('button', { name: /Approve/ }))
    expect(screen.getByRole('dialog').querySelector('small')).toBeNull()
  })
})

describe('RunDockStages', () => {
  const stages = [
    { name: 'Collect', note: '2 steps · 0:48', state: 'done' as const },
    { name: 'Review', note: 'Waiting on Dana W.', state: 'current' as const },
    { name: 'Publish', note: 'Failed at portal.notify', state: 'failed' as const },
    { name: 'Archive', note: 'Not started', state: 'upcoming' as const },
  ]

  it('lists the stages with where each stands, in words for a screen reader', () => {
    render(<RunDockStages stages={stages} />)
    const items = within(screen.getByRole('list', { name: 'Stages' })).getAllByRole('listitem')
    expect(items.map((li) => li.textContent)).toEqual([
      'Done: Collect2 steps · 0:48',
      'Current stage: ReviewWaiting on Dana W.',
      'Has an error: PublishFailed at portal.notify',
      'Not started: ArchiveNot started',
    ])
  })

  it('marks the current stage, and shows a failure in the danger ink', () => {
    render(<RunDockStages stages={stages} />)
    expect(screen.getByText('Review').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Collect').closest('li')).not.toHaveAttribute('aria-current')
    expect(screen.getByText('Failed at portal.notify')).toHaveClass('text-danger-fg')
    expect(screen.getByText('Waiting on Dana W.')).toHaveClass('text-ink-soft')
  })

  it('shows the facts under the stages when it has them, and none when it has not', () => {
    const { container, rerender } = render(<RunDockStages stages={stages} />)
    expect(container.querySelector('dl')).toBeNull()
    rerender(
      <RunDockStages
        stages={stages}
        facts={[
          ['Owner', 'Dana W.'],
          ['Started', '09:02'],
        ]}
      />,
    )
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['Owner', 'Started'])
    expect(screen.getByText('Dana W.', { selector: 'dd' })).toHaveAttribute('title', 'Dana W.')
  })
})

describe('RunDockAttention', () => {
  const approve = vi.fn()
  const decline = vi.fn()
  const groups = [
    {
      title: 'Needs approval',
      tone: 'needs' as const,
      items: [
        {
          id: 'a',
          title: 'Approve the vendor',
          meta: 'Review · since 09:14',
          note: 'Two quotes differ.',
          actions: [
            { label: 'Approve', primary: true, onClick: approve },
            { label: 'Decline', onClick: decline },
          ],
        },
      ],
    },
    {
      title: 'Errors',
      tone: 'danger' as const,
      items: [{ id: 'b', title: 'portal.notify failed' }],
    },
    { title: 'Nothing here', tone: 'danger' as const, items: [] },
  ]

  it('lists a headed group for each kind, with its count, and leaves out an empty one', () => {
    render(<RunDockAttention groups={groups} />)
    expect(screen.getByRole('heading', { level: 3, name: /Needs approval/ })).toHaveTextContent('1')
    expect(screen.getByRole('list', { name: 'Errors' })).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Nothing here' })).not.toBeInTheDocument()
  })

  it('shows what each item says, only the parts it has', () => {
    render(<RunDockAttention groups={groups} />)
    expect(
      screen.getByRole('heading', { level: 4, name: 'Approve the vendor' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Review · since 09:14')).toBeInTheDocument()
    expect(screen.getByText('Two quotes differ.')).toBeInTheDocument()
    const bare = screen.getByText('portal.notify failed').closest('li')!
    expect(bare.querySelectorAll('p')).toHaveLength(0)
    expect(within(bare).queryByRole('button')).not.toBeInTheDocument()
  })

  it('offers each item’s actions, the primary one in the brand fill', async () => {
    render(<RunDockAttention groups={groups} />)
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
    await userEvent.click(screen.getByRole('button', { name: 'Decline' }))
    expect(approve).toHaveBeenCalledTimes(1)
    expect(decline).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveClass('bg-brand-solid')
    expect(screen.getByRole('button', { name: 'Decline' })).not.toHaveClass('bg-brand-solid')
  })

  it('draws no actions for an empty list of them', () => {
    render(
      <RunDockAttention
        groups={[
          { title: 'Errors', tone: 'danger', items: [{ id: 'x', title: 'Failed', actions: [] }] },
        ]}
      />,
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
