import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ExportMenu } from './export-menu'
import { DEFAULT_GRID_LABELS as labels } from './labels'
describe('ExportMenu', () => {
  it('exports one format directly, or omits export without any formats', () => {
    const onExport = vi.fn()
    const { rerender } = render(
      <ExportMenu
        formats={['csv']}
        selectedCount={0}
        totalCount={20}
        disabled={false}
        onExport={onExport}
        labels={labels}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(onExport).toHaveBeenCalledWith('csv', 'all')
    rerender(
      <ExportMenu
        formats={[]}
        selectedCount={0}
        totalCount={0}
        disabled={false}
        onExport={onExport}
        labels={labels}
      />,
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
  it('defaults to selected rows, allows all matching rows and resets scope on reopening', () => {
    const onExport = vi.fn()
    render(
      <ExportMenu
        formats={['csv', 'json', { id: 'xlsx', label: 'Excel', hint: 'Workbook' }]}
        selectedCount={2}
        totalCount={20}
        disabled={false}
        onExport={onExport}
        labels={labels}
      />,
    )
    const open = () => fireEvent.click(screen.getByRole('button', { name: 'Export' }))
    open()
    fireEvent.click(screen.getByRole('menuitem', { name: /JSON/ }))
    expect(onExport).toHaveBeenLastCalledWith('json', 'selected')
    open()
    fireEvent.click(screen.getByRole('radio', { name: /All/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Excel.*Workbook/ }))
    expect(onExport).toHaveBeenLastCalledWith('xlsx', 'all')
    open()
    fireEvent.click(screen.getByRole('menuitem', { name: /CSV/ }))
    expect(onExport).toHaveBeenLastCalledWith('csv', 'selected')
    open()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
  it('uses all rows when nothing is selected and respects disabled export', () => {
    const onExport = vi.fn(),
      { rerender } = render(
        <ExportMenu
          formats={['csv', 'json']}
          selectedCount={0}
          totalCount={20}
          disabled={false}
          onExport={onExport}
          labels={labels}
        />,
      )
    fireEvent.click(screen.getByRole('button', { name: 'Export' }))
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitem', { name: /CSV/ }))
    expect(onExport).toHaveBeenCalledWith('csv', 'all')
    rerender(
      <ExportMenu
        formats={['csv']}
        selectedCount={0}
        totalCount={20}
        disabled
        onExport={onExport}
        labels={labels}
      />,
    )
    const blocked = screen.getByRole('button', { name: 'Export CSV' })
    expect(blocked).toHaveAttribute('aria-disabled', 'true')
    onExport.mockClear()
    fireEvent.click(blocked)
    expect(onExport).not.toHaveBeenCalled()
  })
})
