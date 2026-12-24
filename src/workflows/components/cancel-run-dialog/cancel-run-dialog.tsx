import { Button } from '../../../primitives/button'
import { Modal } from '../../../primitives/modal'
import type { CancelRunDialogLabels, CancelRunDialogProps } from './types'

const LABELS: CancelRunDialogLabels = {
  title: (runId) => `Cancel run ${runId}?`,
  description: 'Steps still to come won’t run.',
  keep: 'Keep it running',
  cancel: 'Cancel run',
}

/** Asks before a run is canceled, from a list of runs or from the run's own page. */
export function CancelRunDialog({
  className = '',
  runId,
  onClose,
  onCancel,
  labels,
}: CancelRunDialogProps) {
  const text = { ...LABELS, ...labels }
  return (
    <Modal
      className={className}
      open={runId !== null}
      onOpenChange={(open) => !open && onClose()}
      title={text.title(runId ?? '')}
      description={text.description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {text.keep}
          </Button>
          <Button
            variant="danger-solid"
            onClick={() => {
              onCancel()
              onClose()
            }}
          >
            {text.cancel}
          </Button>
        </>
      }
    />
  )
}
