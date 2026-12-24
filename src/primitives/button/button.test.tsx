import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './button'
import { buttonClass } from './classes'

describe('Button', () => {
  it('is type="button" unless told otherwise, so it never submits a form by accident', () => {
    render(
      <>
        <Button>Cancel</Button>
        <Button type="submit">Save</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute('type', 'button')
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'submit')
  })

  it('calls onClick when pressed', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does nothing while disabled', async () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toBeDisabled()
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('draws both icons around the label and is still named by the label', () => {
    render(
      <Button icon={<svg data-testid="lead" />} trailingIcon={<svg data-testid="trail" />}>
        Export
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Export' })
    expect(button).toContainElement(screen.getByTestId('lead'))
    expect(button).toContainElement(screen.getByTestId('trail'))
    expect(screen.getByTestId('lead').compareDocumentPosition(screen.getByTestId('trail'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })

  it('passes native attributes and its ref through to the button', () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Button ref={ref} aria-expanded={true} name="export">
        Export
      </Button>,
    )
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Export' }))
    expect(ref.current).toHaveAttribute('aria-expanded', 'true')
    expect(ref.current).toHaveAttribute('name', 'export')
  })
})

describe('buttonClass', () => {
  it('defaults to the secondary variant at the medium height', () => {
    const classes = buttonClass({}).split(' ')
    expect(classes).toContain('h-9')
    expect(classes).toContain('bg-panel-solid')
  })

  it('gives each size its own fixed height', () => {
    expect(buttonClass({ size: 'xs' }).split(' ')).toContain('h-7')
    expect(buttonClass({ size: 'sm' }).split(' ')).toContain('h-8')
    expect(buttonClass({ size: 'lg' }).split(' ')).toContain('h-11')
  })

  it('fills its container only when block, and keeps the caller class last', () => {
    expect(buttonClass({}).split(' ')).not.toContain('w-full')
    const classes = buttonClass({ block: true, className: 'mt-4' }).split(' ')
    expect(classes).toContain('w-full')
    expect(classes.at(-1)).toBe('mt-4')
  })

  it('draws the glass dots on a primary button only, hidden in dark mode', () => {
    const { container, rerender } = render(<Button variant="primary">Save</Button>)
    const dots = container.querySelector('[data-glass-dots]')
    expect(dots).toHaveAttribute('aria-hidden', 'true')
    expect(dots).toHaveClass('dark:hidden')
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAccessibleName('Save')
    for (const variant of ['secondary', 'ghost', 'danger', 'danger-solid', 'inverse'] as const) {
      rerender(<Button variant={variant}>Save</Button>)
      expect(container.querySelector('[data-glass-dots]')).toBeNull()
    }
  })

  it('frames the dots with relative, unless the caller has placed the button', () => {
    expect(buttonClass({ variant: 'primary' }).split(' ')).toContain('relative')
    expect(buttonClass({ variant: 'secondary' }).split(' ')).not.toContain('relative')
    const placed = buttonClass({ variant: 'primary', className: 'absolute top-2 right-2' })
    expect(placed.split(' ')).not.toContain('relative')
    expect(placed.split(' ')).toContain('isolate')
  })

  describe('loading', () => {
    it('is busy and inert, but not disabled, so it keeps focus', async () => {
      const onClick = vi.fn()
      render(
        <Button loading onClick={onClick}>
          Saving…
        </Button>,
      )
      const button = screen.getByRole('button', { name: 'Saving…' })
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(button).toHaveAttribute('aria-disabled', 'true')
      expect(button).not.toBeDisabled()
      await userEvent.click(button)
      expect(onClick).not.toHaveBeenCalled()
      button.focus()
      expect(button).toHaveFocus()
    })

    it('does not submit its form, and puts a spinner where the icon was', async () => {
      const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
      const { container } = render(
        <form onSubmit={onSubmit}>
          <Button type="submit" loading icon={<svg data-testid="icon" />}>
            Saving…
          </Button>
        </form>,
      )
      await userEvent.click(screen.getByRole('button'))
      expect(onSubmit).not.toHaveBeenCalled()
      expect(screen.queryByTestId('icon')).not.toBeInTheDocument()
      expect(container.querySelector('.animate-spin')).not.toBeNull()
    })

    it('is an ordinary button when not loading', () => {
      render(<Button>Save</Button>)
      const button = screen.getByRole('button', { name: 'Save' })
      expect(button).not.toHaveAttribute('aria-busy')
      expect(button).not.toHaveAttribute('aria-disabled')
    })
  })
})
