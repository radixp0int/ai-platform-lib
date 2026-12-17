import type { ReplySendAction } from './types'

const ACTIONS: readonly ReplySendAction[] = ['queue', 'steer', 'stop-and-send']

export type ReplySendOption = { id: ReplySendAction; disabled: boolean }

export function resolveReplySendOptions(
  preferred: ReplySendAction = 'queue',
  disabledActions: readonly ReplySendAction[] = [],
  canSteer = false,
) {
  const options: ReplySendOption[] = ACTIONS.filter((id) => id !== 'steer' || canSteer).map(
    (id) => ({ id, disabled: disabledActions.includes(id) }),
  )
  const selected = options.find(({ id, disabled }) => id === preferred && !disabled)
  const firstEnabled = options.find(({ disabled }) => !disabled)
  return { options, action: (selected ?? firstEnabled)?.id }
}
