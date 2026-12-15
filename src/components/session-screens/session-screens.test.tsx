import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SignInErrorScreen } from './sign-in-error-screen'
import { SignedOutScreen } from './signed-out-screen'
import { SigningOutScreen } from './signing-out-screen'

const link = (name: string) => screen.getByRole('link', { name })

describe('SignInErrorScreen', () => {
  it('is an alert with a retry and a way back, under a signed-out bar', () => {
    const onRetry = vi.fn()
    render(<SignInErrorScreen appName="Acme" signInHref="/in" onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Sign-in error')
    expect(screen.getByRole('heading', { name: 'Sign-in error' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
    expect(link('Back to sign in')).toHaveAttribute('href', '/in')
    expect(link('Sign in')).toHaveAttribute('href', '/in')
  })

  it('offers only the way back when there is nothing to retry', () => {
    render(<SignInErrorScreen appName="Acme" signInHref="/in" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(link('Back to sign in')).toBeInTheDocument()
  })

  it('says who to ask only when it has somewhere to send them', () => {
    const { rerender } = render(<SignInErrorScreen appName="Acme" signInHref="/in" />)
    expect(screen.queryByText('Still stuck?', { exact: false })).not.toBeInTheDocument()
    rerender(<SignInErrorScreen appName="Acme" signInHref="/in" helpHref="/help" />)
    expect(link('Contact your admin')).toHaveAttribute('href', '/help')
  })

  it('takes the host’s words and keeps the rest', () => {
    render(<SignInErrorScreen appName="Acme" signInHref="/in" labels={{ title: 'No entry' }} />)
    expect(screen.getByRole('heading', { name: 'No entry' })).toBeInTheDocument()
    expect(link('Back to sign in')).toBeInTheDocument()
  })
})

describe('SignedOutScreen', () => {
  it('names the app and offers to sign in again', () => {
    render(<SignedOutScreen appName="Acme" signInHref="/in" />)
    expect(screen.getByRole('status')).toHaveTextContent('signed out of Acme on this device')
    expect(link('Sign in again')).toHaveAttribute('href', '/in')
    expect(screen.queryByRole('link', { name: 'Use a different account' })).not.toBeInTheDocument()
  })

  it('offers another account when there is a way to one', () => {
    render(<SignedOutScreen appName="Acme" signInHref="/in" switchAccountHref="/switch" />)
    expect(link('Use a different account')).toHaveAttribute('href', '/switch')
  })
})

describe('SigningOutScreen', () => {
  it('says what is happening and names the progress line', () => {
    render(<SigningOutScreen appName="Acme" />)
    expect(screen.getByRole('status')).toHaveTextContent('Signing you out')
    expect(screen.getByRole('progressbar', { name: 'Signing out' })).toBeInTheDocument()
  })

  it('keeps the app’s own bar, out of reach', () => {
    render(<SigningOutScreen appName="Acme" topBar={<button type="button">Search</button>} />)
    expect(screen.getByText('Search').closest('[inert]')).not.toBeNull()
  })
})
