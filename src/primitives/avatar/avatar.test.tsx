import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Avatar } from './avatar'

const root = (container: HTMLElement) => container.firstElementChild as HTMLElement

describe('Avatar content', () => {
  it('shows text, in a span that is not a control', () => {
    const { container } = render(<Avatar variant="text" text="AB" />)
    expect(root(container).tagName).toBe('SPAN')
    expect(root(container)).toHaveTextContent('AB')
    expect(root(container)).not.toHaveAttribute('role')
    expect(root(container)).toHaveAttribute('data-avatar')
  })

  it('shows an image with its alt text', () => {
    render(<Avatar variant="image" src="/ada.png" alt="Ada Lovelace" />)
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveAttribute('src', '/ada.png')
  })

  it('shows an icon, named by its label, with the glyph itself hidden', () => {
    render(<Avatar variant="icon" icon={<svg data-testid="glyph" />} label="Assistant" />)
    expect(screen.getByRole('img', { name: 'Assistant' })).toBeInTheDocument()
    expect(screen.getByTestId('glyph').parentElement).toHaveAttribute('aria-hidden', 'true')
  })

  it('does not let its content props leak onto the element', () => {
    const { container } = render(<Avatar variant="text" text="AB" data-x="1" aria-label="Ab" />)
    expect(root(container)).toHaveAttribute('data-x', '1')
    expect(root(container)).not.toHaveAttribute('text')
    expect(root(container)).not.toHaveAttribute('variant')
  })
})

describe('Avatar look', () => {
  it('is a circle of 36px in neutral by default', () => {
    const { container } = render(<Avatar variant="text" text="A" />)
    expect(root(container)).toHaveClass('rounded-full', 'size-9', 'bg-ink-soft')
  })

  it.each([
    ['xs', 'size-5'],
    ['sm', 'size-7'],
    ['md', 'size-9'],
    ['lg', 'size-16'],
  ] as const)('has a %s size', (size, cls) => {
    const { container } = render(<Avatar variant="text" text="A" size={size} />)
    expect(root(container)).toHaveClass(cls)
  })

  it.each([
    ['neutral', 'bg-ink-soft'],
    ['soft', 'bg-chip'],
    ['brand', 'bg-brand-solid'],
    ['accent', 'bg-accent'],
  ] as const)('has a %s tone', (tone, cls) => {
    const { container } = render(<Avatar variant="text" text="A" tone={tone} />)
    expect(root(container)).toHaveClass(cls)
  })

  it('can be square', () => {
    const { container } = render(<Avatar variant="text" text="A" shape="square" />)
    expect(root(container)).toHaveClass('rounded-control')
  })

  it('takes a pixel size, never under 16, with type scaled to it', () => {
    const { container, rerender } = render(<Avatar variant="text" text="A" size={50} />)
    expect(root(container)).toHaveStyle({ width: '50px', height: '50px', fontSize: '18px' })
    rerender(<Avatar variant="text" text="A" size={10} />)
    expect(root(container)).toHaveStyle({ width: '16px', height: '16px', fontSize: '8px' })
  })

  it('merges the caller’s style and class', () => {
    const { container } = render(
      <Avatar variant="text" text="A" size={40} style={{ opacity: 0.5 }} className="mine" />,
    )
    expect(root(container)).toHaveStyle({ opacity: '0.5', width: '40px' })
    expect(root(container)).toHaveClass('mine')
  })

  it('takes a style with a named size too', () => {
    const { container } = render(<Avatar variant="text" text="A" style={{ opacity: 0.5 }} />)
    expect(root(container)).toHaveStyle({ opacity: '0.5' })
  })
})

describe('Avatar as a button', () => {
  it('becomes a button when it has an onClick', async () => {
    const onClick = vi.fn()
    render(<Avatar variant="icon" icon={<svg />} label="Open profile" onClick={onClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open profile' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('has no name of its own for text, which then names it', () => {
    render(<Avatar variant="text" text="AB" onClick={() => {}} />)
    expect(screen.getByRole('button', { name: 'AB' })).toBeInTheDocument()
  })

  it('keeps a tap target of 24px: the extra-small size and pixel sizes grow', () => {
    const { container, rerender } = render(
      <Avatar variant="text" text="A" size="xs" onClick={() => {}} />,
    )
    expect(root(container)).toHaveClass('size-6')
    rerender(<Avatar variant="text" text="A" size={16} onClick={() => {}} />)
    expect(root(container)).toHaveStyle({ width: '24px', height: '24px' })
    rerender(<Avatar variant="text" text="A" size="lg" onClick={() => {}} />)
    expect(root(container)).toHaveClass('size-16', 'cursor-pointer')
  })
})
