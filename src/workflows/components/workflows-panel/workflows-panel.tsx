import { useState } from 'react'
import { MenuPanelLabel, MenuPanelRow, MenuPanelSearch } from '../../../components/side-menu'
import type { WorkflowPanelStatus, WorkflowsPanelProps } from './types'
import { WorkflowPanelRow } from './workflow-panel-row'

/** The panel's groups, in order: what needs you, then what waits on others, runs, and sits idle. */
const GROUPS: { label: string; statuses: WorkflowPanelStatus[] }[] = [
  { label: 'Needs you', statuses: ['needs', 'failed'] },
  { label: 'Waiting on someone', statuses: ['waiting'] },
  { label: 'Running', statuses: ['running'] },
  { label: 'Idle', statuses: ['idle'] },
]

/**
 * The side panel of a workflows app: find a workflow, All workflows, then each
 * workflow under where its live run stands. Built from the side menu's pieces.
 */
export function WorkflowsPanel({
  className = '',
  workflows,
  hrefFor,
  allHref,
  activeId,
  currentId,
  allCurrent,
  onNavigate,
}: WorkflowsPanelProps) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const found = workflows.filter((item) => item.name.toLowerCase().includes(needle))
  const needYou = workflows.filter((item) => item.status === 'needs').length
  const row = (item: (typeof workflows)[number]) => (
    <WorkflowPanelRow
      key={item.id}
      item={item}
      href={hrefFor(item.id)}
      current={item.id === (activeId ?? currentId)}
      onNavigate={onNavigate}
    />
  )
  return (
    <div className={`flex flex-col gap-0.5 ${className}`}>
      <MenuPanelSearch
        label="Find a workflow"
        placeholder="Find a workflow"
        value={query}
        onValueChange={setQuery}
      />
      {needle ? (
        <>
          <MenuPanelLabel>Workflows</MenuPanelLabel>
          {found.map(row)}
          {found.length === 0 && (
            <p className="px-2 py-3 text-ui-sm text-ink-soft">No workflow called “{query}”.</p>
          )}
        </>
      ) : (
        <>
          <MenuPanelRow
            href={allHref}
            current={allCurrent}
            name="All workflows"
            sub={`${workflows.length} workflows${needYou ? ` · ${needYou} need you` : ''}`}
            onNavigate={onNavigate}
          />
          {GROUPS.map((group) => {
            const items = workflows.filter((item) => group.statuses.includes(item.status))
            return items.length === 0 ? null : (
              <div key={group.label} className="flex flex-col gap-0.5">
                <MenuPanelLabel>{group.label}</MenuPanelLabel>
                {items.map(row)}
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}
