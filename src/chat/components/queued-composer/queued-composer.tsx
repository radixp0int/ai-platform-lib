import { useRef, useState } from 'react'
import { resolveReplySendOptions } from '../../engine/reply-send-options'
import { Composer, type ComposerProps } from '../composer'
import { QueueDock, QueueDraft, type QueueDockHandle } from '../queue-dock'
import type { QueueStyle } from '../../../lib/settings/queue-style'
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
  // `true`, or left out, is the full dock: what the flag meant before styles.
  const queueStyle: QueueStyle = features.queue === 'simple' ? 'simple' : 'advanced'
  const simple = queueOn && queueStyle === 'simple'
  // A message pulled back out of the simple strip, on its way to the box.
  const [pulled, setPulled] = useState<ComposerProps['insert']>()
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

  // A simple queue has no chains: nothing in the strip could show one, so the
  // composer has no Queue button either.
  const dockedChain = queueOn && !simple ? chain : undefined
  const planning = dockedChain?.state?.phase === 'planning'
  // The simple strip has no draft preview row, so it is never handed a draft.
  const queuesDraft = queueOn && !simple && (planning || replySendAction === 'queue')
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
            queueStyle={queueStyle}
            onPull={
              simple
                ? (id) => {
                    const item = queue.find((q) => q.id === id)
                    if (!item) return
                    setPulled((p) => ({
                      id: (p?.id ?? 0) + 1,
                      text: item.text,
                      attachments: item.attachments,
                    }))
                    onRemoveQueued(id)
                  }
                : undefined
            }
          />
          <Composer
            {...shared}
            docked
            onDraftChange={onDraftChange}
            insert={pulled}
            suggestions={suggestOn ? suggestions : undefined}
            chain={dockedChain}
          />
        </>
      )}
    </QueueDraft>
  )
}
