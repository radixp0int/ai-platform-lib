import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Markdown } from './markdown'

const parsed = vi.hoisted(() => vi.fn())
vi.mock('react-markdown', () => ({
  default: ({ children }: { children: string }) => {
    parsed(children)
    return <div>{children}</div>
  },
}))

describe('Markdown parsing', () => {
  it('does not parse an unchanged answer again when its citation callback changes', () => {
    parsed.mockClear()
    const { rerender } = render(<Markdown text="Earlier answer" onCite={() => {}} />)
    const before = parsed.mock.calls.length
    rerender(<Markdown text="Earlier answer" onCite={() => {}} />)
    expect(parsed).toHaveBeenCalledTimes(before)
    rerender(<Markdown text="Earlier answer changed" onCite={() => {}} />)
    expect(parsed).toHaveBeenCalledTimes(before + 1)
  })
})
