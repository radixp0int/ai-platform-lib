import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Greeting } from './greeting'

afterEach(() => vi.useRealTimers())

const at = (hour: number) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 1, hour, 0))
}

describe('Greeting', () => {
  it.each([
    [6, 'Good morning'],
    [11, 'Good morning'],
    [12, 'Good afternoon'],
    [17, 'Good afternoon'],
    [18, 'Good evening'],
    [23, 'Good evening'],
  ])('at %i:00 says “%s”', (hour, words) => {
    at(hour)
    render(<Greeting name="Ada" />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(`${words}, Ada.`)
  })

  it('asks what we are working on, unless told another question', () => {
    const { rerender } = render(<Greeting name="Ada" />)
    expect(screen.getByText('What are we working on?')).toBeInTheDocument()
    rerender(<Greeting name="Ada" question="Where shall we start?" />)
    expect(screen.getByText('Where shall we start?')).toBeInTheDocument()
  })

  it('takes its own salutation', () => {
    render(<Greeting name="Ada" salutation="Welcome back" />)
    expect(screen.getByRole('heading')).toHaveTextContent('Welcome back, Ada.')
  })
})
