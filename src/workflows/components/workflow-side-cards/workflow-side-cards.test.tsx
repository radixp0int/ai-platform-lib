import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WorkflowApprovers, WorkflowStats, WorkflowSystems } from './workflow-side-cards'

describe('Workflow detail cards', () => {
  it('names each approval step, its decision maker and its condition', () => {
    render(
      <WorkflowApprovers
        approvers={[
          { initials: 'DW', step: 'Budget approval', who: 'Dana W.', when: 'Over $50,000' },
          { step: 'Legal approval', who: 'Legal team', when: 'Every contract' },
        ]}
      />,
    )
    const rows = within(screen.getByRole('region', { name: 'Who decides' })).getAllByRole(
      'listitem',
    )
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Budget approvalDana W.Over $50,000')
    expect(rows[1]).toHaveTextContent('Legal approvalLegal teamEvery contract')
  })

  it('lists connected systems in a named region, including an empty configuration', () => {
    const { rerender } = render(<WorkflowSystems systems={['SharePoint', 'Salesforce']} />)
    const region = screen.getByRole('region', { name: 'Connected systems' })
    expect(
      within(region)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['SharePoint', 'Salesforce'])
    rerender(<WorkflowSystems systems={[]} />)
    expect(within(region).queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('pairs metrics with values and supports a custom reporting period and note', () => {
    const { rerender } = render(
      <WorkflowStats
        stats={[
          ['Completed', '31'],
          ['Success rate', '98%'],
        ]}
        note="One run needs review."
      />,
    )
    const region = screen.getByRole('region', { name: 'Last 30 days' })
    expect(
      within(region)
        .getAllByRole('term')
        .map((item) => item.textContent),
    ).toEqual(['Completed', 'Success rate'])
    expect(
      within(region)
        .getAllByRole('definition')
        .map((item) => item.textContent),
    ).toEqual(['31', '98%'])
    expect(within(region).getByText('One run needs review.')).toBeInTheDocument()
    rerender(<WorkflowStats stats={[]} heading="This week" />)
    expect(screen.getByRole('region', { name: 'This week' })).toBeInTheDocument()
    expect(screen.queryByText('One run needs review.')).not.toBeInTheDocument()
  })
})
