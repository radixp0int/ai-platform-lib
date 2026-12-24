import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RunLog } from './run-log'
import type { LogEntry } from '../../engine'

describe('RunLog', () => {
  it('attributes known steps, preserves external sources and formats elapsed time', () => {
    const onSelectStep = vi.fn(),
      onClose = vi.fn()
    const entries: LogEntry[] = [
      { id: 'a', at: 0, elapsedMs: -1000, level: 'info', text: 'Starting', stepId: 'known' },
      {
        id: 'b',
        at: 1,
        elapsedMs: 61500,
        level: 'warn',
        source: 'Server',
        stepId: 'unknown',
        text: 'Retrying',
      },
      { id: 'c', at: 2, elapsedMs: 2000, level: 'error', text: 'Request failed' },
      { id: 'd', at: 3, elapsedMs: 3000, level: 'human', text: 'Approved' },
    ]
    const { container, rerender } = render(
      <RunLog
        entries={entries}
        trimmed={1}
        open
        stepTitles={new Map([['known', 'Validate request']])}
        onSelectStep={onSelectStep}
        onOpenChange={onClose}
      />,
    )
    expect(screen.getByText('1 earlier line trimmed')).toBeInTheDocument()
    expect(screen.getByText('0:00')).toBeInTheDocument()
    expect(screen.getByText('1:02')).toBeInTheDocument()
    expect(screen.getByText('Server')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Validate request.*Starting/ }))
    expect(onSelectStep).toHaveBeenCalledWith('known')
    fireEvent.click(screen.getByRole('button', { name: 'Hide run log' }))
    expect(onClose).toHaveBeenCalledOnce()
    rerender(
      <RunLog
        entries={[]}
        trimmed={2}
        open={false}
        stepTitles={new Map()}
        onSelectStep={onSelectStep}
        onOpenChange={onClose}
      />,
    )
    expect(screen.getByText('Nothing has happened in this run yet.')).toBeInTheDocument()
    expect(screen.getByText('2 earlier lines trimmed')).toBeInTheDocument()
    expect(container.firstChild).toHaveStyle({ height: 0 })
  })
})
