import { render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DiffViewer } from './diff-viewer'

const drawn = vi.hoisted(() => vi.fn())
vi.mock('./parts', async (load) => {
  const actual = await load<typeof import('./parts')>()
  return {
    ...actual,
    Tokens: (props: Parameters<typeof actual.Tokens>[0]) => {
      drawn()
      return <actual.Tokens {...props} />
    },
  }
})

it.each(['split', 'unified'] as const)(
  'does not redraw %s code for an unrelated update',
  (view) => {
    drawn.mockClear()
    const { rerender } = render(
      <DiffViewer original={'a\nb'} modified={'a\nB'} title="Before" view={view} />,
    )
    const before = drawn.mock.calls.length
    expect(before).toBeGreaterThan(0)
    rerender(<DiffViewer original={'a\nb'} modified={'a\nB'} title="After" view={view} />)
    expect(drawn).toHaveBeenCalledTimes(before)
  },
)
