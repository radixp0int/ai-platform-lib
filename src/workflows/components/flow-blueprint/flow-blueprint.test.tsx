import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FlowBlueprint } from './flow-blueprint'
import type { BlueprintStage } from './types'
const stages: BlueprintStage[] = [
  {
    id: 'start',
    name: 'Start',
    status: 'done',
    columns: [
      [
        { id: 'a', status: 'done' },
        { id: 'b', status: 'done' },
      ],
    ],
  },
  {
    id: 'review',
    name: 'Review',
    status: 'current',
    columns: [
      [
        { id: 'c', status: 'waiting' },
        { id: 'd', status: 'queued' },
        { id: 'e', status: 'skipped' },
      ],
      [
        { id: 'f', status: 'done' },
        { id: 'g', status: 'running' },
      ],
    ],
  },
]
describe('FlowBlueprint', () => {
  it('joins uneven columns and distinguishes completed, active, pending and skipped paths', () => {
    render(<FlowBlueprint stages={stages} label="Run shape" />)
    const image = screen.getByRole('img', { name: 'Run shape' })
    const paths = [...image.querySelectorAll('svg path[stroke]')]
    expect(paths).toHaveLength(4)
    for (const stroke of ['done', 'active', 'pending', 'skipped'])
      expect(paths.some((p) => p.getAttribute('stroke') === `var(--workflow-edge-${stroke})`)).toBe(
        true,
      )
  })
  it('uses only explicit valid cross-column edges and numbers definition stages', () => {
    render(
      <FlowBlueprint
        stages={stages}
        label="Definition"
        appearance="definition"
        edges={[
          { from: 'a', to: 'c' },
          { from: 'missing', to: 'c' },
          { from: 'a', to: 'b' },
        ]}
      />,
    )
    const image = screen.getByRole('img')
    expect(image.querySelectorAll('svg path[stroke]')).toHaveLength(1)
    expect(screen.getByText('01')).toBeInTheDocument()
    expect(screen.getByText('02')).toBeInTheDocument()
    expect(image.querySelectorAll('.border-dashed').length).toBeGreaterThan(1)
  })
  it('can render an empty shape and a single-to-many join without invalid geometry', () => {
    const { rerender } = render(<FlowBlueprint stages={[]} label="Empty" />)
    expect(screen.getByRole('img').querySelector('svg')).toHaveAttribute('viewBox', '0 0 100 72')
    rerender(
      <FlowBlueprint
        stages={[
          {
            ...stages[0],
            columns: [
              [{ id: 'a', status: 'done' }],
              [
                { id: 'b', status: 'done' },
                { id: 'c', status: 'done' },
              ],
            ],
          },
        ]}
        label="Fan out"
      />,
    )
    expect(
      screen.getByRole('img').querySelector('path[stroke]')?.getAttribute('d')?.match(/M/g),
    ).toHaveLength(2)
  })
})
