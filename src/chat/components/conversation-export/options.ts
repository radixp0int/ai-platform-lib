import { CopyIcon, DocumentIcon, DownloadIcon } from '../../../primitives/icons'

export const EXPORT_OPTIONS = {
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
