export type CancelRunDialogLabels = {
  title: (runId: string) => string
  description: string
  keep: string
  cancel: string
}

export type CancelRunDialogProps = {
  className?: string
  /** The run being asked about; the dialog is shut without one. */
  runId: string | null
  /** The dialog was dismissed, or the run canceled. */
  onClose: () => void
  /** The reader confirmed. */
  onCancel: () => void
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<CancelRunDialogLabels>
}
