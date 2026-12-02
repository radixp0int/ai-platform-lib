import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Source } from '../../../engine/types'
import type { ReferenceOriginalProps } from '../types'
import { OriginalDialog } from './original-dialog'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})

const SOURCE: Source = { id: 4, title: 'Renewal policy', markdown: '' }
const drawn = (p: ReferenceOriginalProps) => <div data-testid="file">zoom {p.zoom}</div>

function setup(props: Partial<Parameters<typeof OriginalDialog>[0]> = {}) {
  const onOpenChange = vi.fn()
  const view = render(
    <OriginalDialog
      open
      onOpenChange={onOpenChange}
      source={SOURCE}
      renderOriginal={drawn}
      {...props}
    />,
  )
  return { onOpenChange, ...view }
}

describe('OriginalDialog', () => {
  it('is a dialog titled by the source, with what is known about the file under it', () => {
    setup({ meta: 'PDF · 12 pages' })
    expect(screen.getByRole('dialog', { name: 'Renewal policy' })).toHaveAccessibleDescription(
      'PDF · 12 pages',
    )
  })

  it('has no description when it is told nothing about the file', () => {
    setup()
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby')
  })

  it('draws the original in it, with zoom controls', () => {
    setup()
    expect(screen.getByTestId('file')).toHaveTextContent('zoom 1')
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument()
  })

  it('holds no file while it is closed, and starts again at 100% when it opens', () => {
    let props!: ReferenceOriginalProps
    const { rerender, onOpenChange } = setup({ renderOriginal: (p) => ((props = p), drawn(p)) })
    act(() => props.onLoad({}))
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByTestId('file')).toHaveTextContent('zoom 1.25')
    rerender(
      <OriginalDialog
        open={false}
        onOpenChange={onOpenChange}
        source={SOURCE}
        renderOriginal={drawn}
      />,
    )
    expect(screen.queryByTestId('file')).not.toBeInTheDocument()
    rerender(
      <OriginalDialog open onOpenChange={onOpenChange} source={SOURCE} renderOriginal={drawn} />,
    )
    expect(screen.getByTestId('file')).toHaveTextContent('zoom 1')
  })

  it('names its own close and expand buttons, and reports closing', async () => {
    const { onOpenChange } = setup()
    expect(screen.getByRole('button', { name: 'Expand original' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Expand original' }))
    expect(screen.getByRole('button', { name: 'Restore original size' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Close original' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('keeps the keys pressed in it from the panel behind', () => {
    const outer = vi.fn()
    render(
      <div onKeyDown={outer}>
        <OriginalDialog open onOpenChange={() => {}} source={SOURCE} renderOriginal={drawn} />
      </div>,
    )
    fireEvent.keyDown(screen.getByTestId('file'), { key: 'ArrowLeft' })
    expect(outer).not.toHaveBeenCalled()
  })
})
