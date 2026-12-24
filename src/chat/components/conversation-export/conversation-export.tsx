import { useCallback, useState } from 'react'
import { Button } from '../../../primitives/button'
import { ChevronDownIcon, DownloadIcon } from '../../../primitives/icons'
import { Menu, MenuItem } from '../../../primitives/menu'
import { Popover } from '../../../primitives/popover'
import { toast } from '../../../primitives/toast'
import { exportOption, type ConversationExportWording } from './options'
import { PrintTranscript } from './print-transcript'
import {
  EXPORT_FORMATS,
  conversationText,
  downloadDiagnostics,
  type ConversationExportFormat,
  type ConversationTranscript,
} from './transcript'

export type ConversationExportProps = (ConversationTranscript & {
  /** Effective allowlist after applying tenant policy and viewer preferences. */
  formats: readonly ConversationExportFormat[]
  /** Replaces the labels and hints of the formats. */
  wording?: ConversationExportWording
  /** `inverse` for a dark brand band. */
  variant?: 'secondary' | 'inverse'
  /** An answer is running: export waits for it. */
  busy?: boolean
}) & { className?: string }

/** Place in a ThreadHeader or ConversationPreview. An empty list hides the trigger. */
export function ConversationExport({
  className = '',
  formats,
  wording,
  variant,
  busy,
  ...transcript
}: ConversationExportProps) {
  const choices = EXPORT_FORMATS.filter((format) => formats.includes(format))
  if (!choices.length || !transcript.messages.length) return null
  // Changing the conversation or its permissions discards any open menu or print job.
  return (
    <ExportMenu
      className={className}
      key={JSON.stringify([transcript.conversationId, choices])}
      choices={choices}
      wording={wording}
      variant={variant}
      busy={busy}
      transcript={transcript}
    />
  )
}

function ExportMenu({
  className,
  choices,
  wording,
  variant,
  busy,
  transcript,
}: {
  className: string
  wording?: ConversationExportWording
  choices: readonly ConversationExportFormat[]
  variant?: ConversationExportProps['variant']
  busy?: boolean
  transcript: ConversationTranscript
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const [job, setJob] = useState<{ transcript: ConversationTranscript; date: Date } | null>(null)
  const close = useCallback(() => setOpen(false), [])
  const finish = useCallback(() => setJob(null), [])
  const printError = useCallback(() => {
    setJob(null)
    toast.error('Could not open the print dialog.')
  }, [])
  const pending = busy || transcript.messages.some((m) => m.streaming || m.thinkingActive)

  async function run(format: ConversationExportFormat) {
    close()
    if (pending || !choices.includes(format)) return
    const date = new Date()
    if (format === 'pdf') {
      setJob({ transcript, date })
      return
    }
    try {
      if (format === 'copy') {
        await navigator.clipboard.writeText(conversationText(transcript, date))
        toast.success('Conversation copied')
      } else {
        downloadDiagnostics(transcript, date)
      }
    } catch {
      toast.error(
        format === 'copy'
          ? 'Could not copy the conversation. Check clipboard permissions.'
          : 'Could not download diagnostics.',
      )
    }
  }

  return (
    <>
      <Button
        ref={setAnchor}
        className={className}
        variant={variant}
        size="sm"
        disabled={pending}
        aria-haspopup="menu"
        aria-expanded={open && !pending}
        aria-label="Export conversation"
        title={pending ? 'Wait for the answer to finish' : 'Export conversation'}
        icon={<DownloadIcon width={15} height={15} />}
        trailingIcon={<ChevronDownIcon width={13} height={13} className="max-sm:hidden" />}
        onClick={() => setOpen(!open)}
      >
        <span className="max-sm:sr-only">Export</span>
      </Button>
      <Popover
        anchor={anchor}
        open={open && !pending}
        label="Export conversation"
        align="end"
        width={280}
        onOpenChange={setOpen}
      >
        <Menu aria-label="Conversation export options">
          {choices.map((format) => {
            const { label, hint, icon: Icon } = exportOption(format, wording)
            return (
              <MenuItem
                key={format}
                label={label}
                hint={hint}
                icon={<Icon width={17} height={17} />}
                onSelect={() => void run(format)}
              />
            )
          })}
        </Menu>
      </Popover>
      {job && choices.includes('pdf') && (
        <PrintTranscript {...job} onClose={finish} onError={printError} />
      )}
    </>
  )
}
