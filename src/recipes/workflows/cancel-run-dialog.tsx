import { Button } from '../../primitives/button'
import { Modal } from '../../primitives/modal'

/** Asks before a run is canceled, from the list or from the run's own page. */
export function CancelRunDialog({
  runId,
  onClose,
  onCancel,
}: {
  /** The run being asked about; the dialog is shut without one. */
  runId: string | null
  onClose: () => void
  onCancel: () => void
}) {
  return (
    <Modal
      open={runId !== null}
      onOpenChange={(open) => !open && onClose()}
      title={`Cancel run ${runId ?? ''}?`}
      description="Steps still to come won’t run."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep it running
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onCancel()
              onClose()
            }}
          >
            Cancel run
          </Button>
        </>
      }
    />
  )
}
