import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AdaptiveButton } from './adaptive-button'

const button = () => screen.getByRole('button')

describe('AdaptiveButton', () => {
  it('is a button named by its label, with the icon beside it', () => {
    render(<AdaptiveButton label="Export" icon={<svg data-testid="icon" />} />)
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument()
    expect(screen.getByTestId('icon')).toBeInTheDocument()
  })

  it('keeps the label for a screen reader when it collapses to the icon', () => {
    render(<AdaptiveButton icon={<svg />} label="Export" />)
    expect(screen.getByText('Export')).toHaveClass('@max-[30rem]:sr-only')
  })

  it.each([
    ['sm', '@max-[30rem]:w-9'],
    ['md', '@max-[40rem]:w-9'],
    ['lg', '@max-[52rem]:w-9'],
  ] as const)('collapses at %s', (collapseAt, cls) => {
    render(<AdaptiveButton icon={<svg />} label="Export" collapseAt={collapseAt} />)
    expect(button()).toHaveClass(cls)
  })

  it.each([
    ['xs', '@max-[30rem]:w-7'],
    ['sm', '@max-[30rem]:w-8'],
    ['md', '@max-[30rem]:w-9'],
    ['lg', '@max-[30rem]:w-11'],
  ] as const)('keeps a collapsed %s button square', (size, cls) => {
    render(<AdaptiveButton icon={<svg />} label="Export" size={size} />)
    expect(button()).toHaveClass(cls)
  })

  it('takes another accessible name, and a class', () => {
    render(
      <AdaptiveButton
        icon={<svg />}
        label="Export"
        aria-label="Export all chats"
        className="mine"
      />,
    )
    expect(screen.getByRole('button', { name: 'Export all chats' })).toHaveClass('mine')
  })

  it('passes clicks on, and does nothing when disabled', async () => {
    const onClick = vi.fn()
    const { rerender } = render(<AdaptiveButton icon={<svg />} label="Export" onClick={onClick} />)
    await userEvent.click(button())
    expect(onClick).toHaveBeenCalledTimes(1)
    rerender(<AdaptiveButton icon={<svg />} label="Export" onClick={onClick} disabled />)
    await userEvent.click(button())
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(button()).toBeDisabled()
  })
})
