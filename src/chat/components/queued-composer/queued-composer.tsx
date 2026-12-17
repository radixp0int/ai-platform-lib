import { useRef } from 'react'
import { resolveReplySendOptions } from '../../engine/reply-send-options'
import { Composer, type ComposerProps } from '../composer'
import { QueueDock, QueueDraft, type QueueDockHandle } from '../queue-dock'
import type { QueuedComposerProps } from './types'

/**
 * The composer with its send queue parked on top, wired to each other: the
 * draft shows as the dock's ghost row, Up on an empty box reaches into the
 * queue, and Cmd/Ctrl+Enter sends now. It draws no element of its own, so the
 * surface around it sets the width and spacing.
 */
export function QueuedComposer({
  busy,
  queue,
  held,
  onSubmit,
  onStop,
  onSendNow,
  onSteer,
  onSendQueuedNow,
  onEditQueued,
  onEditingQueued,
  onMoveQueued,
  onRemoveQueued,
  onHold,
  onResume,
  onClearQueue,
  chain,
  features = {},
  suggestions,
  typeaheadPool,
  typeaheadStorageKey,
  tools,
  labels,
  suggestionsLabels,
  disabled,
  opening,
}: QueuedComposerProps) {
  const dockRef = useRef<QueueDockHandle>(null)
  const queueOn = features.queue !== false
  const suggestOn = features.suggestions !== false
  const { action: replySendAction } = resolveReplySendOptions(
    features.replySendAction,
    features.disabledReplySendActions,
    !!onSteer,
  )

  /** What the composer is given wherever it stands. */
  const shared = {
    streaming: busy,
    onStop,
    onSteer,
    onSubmit,
    onSendNow,
    onArrowUp: () => dockRef.current?.focusLast(),
    typeaheadPool,
    typeaheadStorageKey,
    tools,
    labels,
    suggestionsLabels,
    disabled,
    queueing: queueOn,
    replySendAction,
    disabledReplySendActions: features.disabledReplySendActions,
  } satisfies Partial<ComposerProps>

  if (opening) return <Composer {...shared} {...opening} docked={false} />

  const dockedChain = queueOn ? chain : undefined
  // Keep the controls available until the reader can finish or cancel a queue they started.
  const planning = dockedChain?.state?.phase === 'planning'
  const canBuild = features.queueBuilder === true || planning
  const queuesDraft = queueOn && (planning || replySendAction === 'queue')
  return (
    <QueueDraft>
      {(draft, onDraftChange) => (
        <>
          <QueueDock
            ref={dockRef}
            items={queue}
            held={held}
            busy={busy}
            draft={queuesDraft ? draft : ''}
            onSendNow={onSendQueuedNow}
            onEdit={onEditQueued}
            onEditing={onEditingQueued}
            onMove={onMoveQueued}
            onRemove={onRemoveQueued}
            onHold={onHold}
            onResume={onResume}
            onClear={onClearQueue}
            chain={dockedChain}
          />
          <Composer
            {...shared}
            docked
            onDraftChange={onDraftChange}
            suggestions={suggestOn ? suggestions : undefined}
            chain={canBuild ? dockedChain : undefined}
          />
        </>
      )}
    </QueueDraft>
  )
}
