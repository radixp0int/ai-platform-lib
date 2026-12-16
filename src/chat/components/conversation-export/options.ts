import { CopyIcon, DocumentIcon, DownloadIcon } from '../../../primitives/icons'
import type { ConversationExportFormat } from './transcript'

export type ConversationExportWording = Partial<
  Record<ConversationExportFormat, { label?: string; hint?: string }>
>

const EXPORT_OPTIONS = {
  pdf: {
    label: 'Print / Save as PDF',
    hint: 'Choose a printer or save a PDF.',
    icon: DocumentIcon,
  },
  copy: { label: 'Copy conversation', hint: 'Copy the transcript with citations.', icon: CopyIcon },
  diagnostics: {
    label: 'Download diagnostics',
    hint: 'IDs, timings and error codes as JSON. Excludes message text.',
    icon: DownloadIcon,
  },
}

export function exportOption(id: ConversationExportFormat, wording?: ConversationExportWording) {
  const defaults = EXPORT_OPTIONS[id]
  const override = wording?.[id]
  return {
    icon: defaults.icon,
    label: override?.label?.trim() || defaults.label,
    hint: override?.hint?.trim() ?? defaults.hint,
  }
}
