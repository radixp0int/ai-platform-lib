import { MENU_STATUS_DOT, MenuPanelRow, type MenuStatus } from '../../../components/side-menu'
import type { NavigateHandler } from '../../../primitives/link'
import type { WorkflowPanelItem, WorkflowPanelStatus } from './types'

const DOT: Record<WorkflowPanelStatus, MenuStatus> = {
  needs: 'warning',
  waiting: 'warning',
  failed: 'danger',
  running: 'info',
  idle: 'idle',
}

const subOf = ({ status, now }: WorkflowPanelItem) =>
  status === 'failed' ? `Failed: ${now ?? 'a step'}` : status === 'idle' ? 'No live run' : now

/** One workflow in the panel or the flyout: its status dot, name and what it is doing. */
export function WorkflowPanelRow({
  item,
  href,
  current,
  onNavigate,
}: {
  item: WorkflowPanelItem
  href: string
  current?: boolean
  onNavigate?: NavigateHandler
}) {
  return (
    <MenuPanelRow
      href={href}
      current={current}
      dot={MENU_STATUS_DOT[DOT[item.status]]}
      name={item.name}
      sub={subOf(item)}
      onNavigate={onNavigate}
    />
  )
}
