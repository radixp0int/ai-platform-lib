import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StageProgress } from './stage-progress'

describe('StageProgress', () => {
  it.each(['default', 'inverse'] as const)(
    'names stages and marks past failures in %s tone',
    (tone) => {
      const { container } = render(
        <StageProgress
          label="Review in progress"
          segments={['done', 'current', 'upcoming']}
          names={['Intake', 'Review', 'Finish']}
          failed={[0]}
          tone={tone}
          current="waiting"
        />,
      )
      expect(screen.getByRole('img', { name: 'Review in progress' })).toBeInTheDocument()
      expect(screen.getByText('Review')).toBeInTheDocument()
      expect(container.querySelectorAll('[data-failed]')).toHaveLength(1)
      expect(container.querySelector('[data-failed]')).toHaveClass('to-danger-solid')
    },
  )
  it.each(['default', 'inverse'] as const)(
    'uses a continuous bar past twelve stages in %s tone',
    (tone) => {
      const { rerender } = render(
        <StageProgress
          label="Progress"
          segments={[...Array(6).fill('done'), 'current', ...Array(6).fill('upcoming')]}
          tone={tone}
          current="failed"
        />,
      )
      const bar = screen.getByRole('img')
      expect(bar.firstElementChild).toHaveStyle({ width: `${(6 / 13) * 100}%` })
      expect(bar.querySelector('[data-mark]')).toHaveStyle({ left: `${(6 / 13) * 100}%` })
      rerender(<StageProgress label="Progress" segments={Array(13).fill('done')} tone={tone} />)
      expect(bar.querySelector('[data-mark]')).toBeNull()
    },
  )
  it('keeps shorter runs segmented and exposes their label', () => {
    render(<StageProgress label="2 of 3" segments={['done', 'current', 'upcoming']} failed={[1]} />)
    const bar = screen.getByRole('img', { name: '2 of 3' })
    expect(bar.children).toHaveLength(3)
    expect(bar.children[1]).toHaveAttribute('data-failed', 'true')
  })
})
