import { MenuPanelLabel, MenuPanelRow } from '../../../components/side-menu'
import type { WorkflowsFlyoutProps } from './types'
import { WorkflowPanelRow } from './workflow-panel-row'

/** The short version of `WorkflowsPanel`, for the card over the rail while the panel is folded. */
export function WorkflowsFlyout({ workflows, hrefFor, allHref, onNavigate }: WorkflowsFlyoutProps) {
  const needYou = workflows.filter((item) => item.status === 'needs' || item.status === 'failed')
  return (
    <>
      {needYou.length > 0 && <MenuPanelLabel>Needs you</MenuPanelLabel>}
      {needYou.map((item) => (
        <WorkflowPanelRow
          key={item.id}
          item={item}
          href={hrefFor(item.id)}
          onNavigate={onNavigate}
        />
      ))}
      <MenuPanelRow href={allHref} name="All workflows" onNavigate={onNavigate} />
    </>
  )
}
