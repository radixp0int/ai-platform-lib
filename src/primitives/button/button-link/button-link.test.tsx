import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ButtonLink } from './button-link'

describe('ButtonLink', () => {
  it('is an anchor drawn as a button', () => {
    render(<ButtonLink href="/workflows">Open workflows</ButtonLink>)
    const link = screen.getByRole('link', { name: 'Open workflows' })
    expect(link).toHaveAttribute('href', '/workflows')
    expect(link).toHaveClass('h-9')
  })

  it('draws an icon before and after the label when given them', () => {
    render(
      <ButtonLink
        href="/x"
        icon={<svg data-testid="before" />}
        trailingIcon={<svg data-testid="after" />}
      >
        Review
      </ButtonLink>,
    )
    const link = screen.getByRole('link')
    expect(link.firstElementChild).toContainElement(screen.getByTestId('before'))
    expect(link.lastElementChild).toContainElement(screen.getByTestId('after'))
  })

  it('draws neither wrapper without an icon', () => {
    render(<ButtonLink href="/x">Review</ButtonLink>)
    expect(screen.getByRole('link').children).toHaveLength(0)
  })

  it('takes the button’s variant, size and class', () => {
    render(
      <ButtonLink href="/x" variant="primary" size="lg" className="mine">
        Go
      </ButtonLink>,
    )
    const link = screen.getByRole('link')
    expect(link).toHaveClass('bg-brand-solid', 'h-11', 'mine')
  })
})
